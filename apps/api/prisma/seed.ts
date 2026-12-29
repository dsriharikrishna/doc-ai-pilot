import { PrismaClient, OrgRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const org = await prisma.organization.upsert({
    where: { slug: 'acme-corp' },
    update: {},
    create: {
      name: 'Acme Corporation',
      slug: 'acme-corp',
      settings: { defaultTimezone: 'UTC' },
    },
  });

  const passwordHash = await bcrypt.hash('Password123!', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@acme.dev' },
    update: { passwordHash },
    create: {
      email: 'admin@acme.dev',
      fullName: 'Alice Admin',
      passwordHash,
    },
  });

  const membership = await prisma.membership.upsert({
    where: {
      organizationId_userId: {
        organizationId: org.id,
        userId: admin.id,
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      userId: admin.id,
      role: OrgRole.OWNER,
    },
  });

  const dept = await prisma.department.upsert({
    where: {
      organizationId_name: {
        organizationId: org.id,
        name: 'Engineering',
      },
    },
    update: {},
    create: {
      organizationId: org.id,
      name: 'Engineering',
    },
  });

  await prisma.departmentMember.upsert({
    where: {
      departmentId_membershipId: {
        departmentId: dept.id,
        membershipId: membership.id,
      },
    },
    update: {},
    create: {
      departmentId: dept.id,
      membershipId: membership.id,
    },
  });

  const existingFolder = await prisma.folder.findFirst({
    where: { organizationId: org.id, name: 'Engineering' },
  });

  const folder =
    existingFolder ??
    (await prisma.folder.create({
      data: {
        organizationId: org.id,
        name: 'Engineering',
      },
    }));

  const existingDoc = await prisma.document.findFirst({
    where: { organizationId: org.id, title: 'Welcome to Acme Knowledge Base' },
  });

  if (!existingDoc) {
    await prisma.document.create({
      data: {
        organizationId: org.id,
        folderId: folder.id,
        authorId: admin.id,
        title: 'Welcome to Acme Knowledge Base',
        contentJson: {
          type: 'doc',
          content: [
            {
              type: 'heading',
              attrs: { level: 1 },
              content: [{ type: 'text', text: 'Welcome to Acme Knowledge Base' }],
            },
            {
              type: 'paragraph',
              content: [
                {
                  type: 'text',
                  text: 'This is the starting workspace document seeded in Sprint 03.',
                },
              ],
            },
          ],
        },
      },
    });
  }

  const starterTemplates = [
    {
      title: 'Engineering RFC',
      icon: '📐',
      contentJson: {
        type: 'doc',
        content: [
          { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Engineering RFC' }] },
          { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '1. Problem Statement' }] },
          { type: 'paragraph', content: [{ type: 'text', text: 'Describe the architectural problem...' }] },
          { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: '2. Proposed Design & Trade-offs' }] },
          { type: 'paragraph', content: [{ type: 'text', text: 'Outline options and trade-offs...' }] },
        ],
      },
    },
    {
      title: 'Meeting Notes',
      icon: '📝',
      contentJson: {
        type: 'doc',
        content: [
          { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Meeting Notes' }] },
          { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Agenda' }] },
          { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Topic 1' }] }] }] },
          { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Action Items' }] },
          { type: 'taskList', content: [{ type: 'taskItem', attrs: { checked: false }, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Follow up...' }] }] }] },
        ],
      },
    },
  ];

  for (const tpl of starterTemplates) {
    const exists = await prisma.document.findFirst({
      where: { organizationId: org.id, title: tpl.title, isTemplate: true },
    });
    if (!exists) {
      await prisma.document.create({
        data: {
          organizationId: org.id,
          authorId: admin.id,
          title: tpl.title,
          icon: tpl.icon,
          isTemplate: true,
          contentJson: tpl.contentJson,
        },
      });
    }
  }

  console.log(`Seeded organization "${org.slug}" and user "${admin.email}".`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
