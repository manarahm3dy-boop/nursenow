import "dotenv/config";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "./index";
import { roles, permissions, rolePermissions, users, services } from "./schema";
import { SYSTEM_PERMISSIONS } from "../lib/permissions-constants";

async function seed() {
  console.log("Starting nursenow database seed...");

  // 1. Upsert Roles
  const roleDefs = [
    {
      name: "ADMIN",
      labelAr: "مدير النظام",
      description: "يمتلك جميع الصلاحيات والتحكم الكامل في المنصة",
      isSystem: true,
    },
    {
      name: "EMPLOYEE",
      labelAr: "موظف",
      description: "يتم تحديد صلاحياته من خلال مكتبة الصلاحيات",
      isSystem: true,
    },
  ];

  const roleMap = new Map<string, string>();
  for (const r of roleDefs) {
    const existing = await db.query.roles.findFirst({
      where: eq(roles.name, r.name),
    });
    if (existing) {
      roleMap.set(r.name, existing.id);
    } else {
      const [inserted] = await db.insert(roles).values(r).returning();
      roleMap.set(r.name, inserted.id);
    }
  }

  // 2. Upsert System Permissions
  const permIds: string[] = [];
  for (const p of SYSTEM_PERMISSIONS) {
    const existing = await db.query.permissions.findFirst({
      where: eq(permissions.code, p.code),
    });
    if (existing) {
      permIds.push(existing.id);
    } else {
      const [inserted] = await db
        .insert(permissions)
        .values({
          code: p.code,
          nameAr: p.nameAr,
          module: p.module,
          description: p.description,
          isSystem: true,
        })
        .returning();
      permIds.push(inserted.id);
    }
  }

  // 3. Assign all permissions to ADMIN role
  const adminRoleId = roleMap.get("ADMIN")!;
  for (const permId of permIds) {
    await db
      .insert(rolePermissions)
      .values({ roleId: adminRoleId, permissionId: permId })
      .onConflictDoNothing();
  }

  // 4. Seed Default Admin from Environment Variables
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME || "مدير النظام";
  const adminPhone = process.env.ADMIN_PHONE || "0500000000";

  if (!adminEmail || !adminPassword) {
    console.warn("ADMIN_EMAIL or ADMIN_PASSWORD not set in environment; skipping admin creation.");
  } else {
    const existingAdmin = await db.query.users.findFirst({
      where: eq(users.email, adminEmail.toLowerCase()),
    });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(adminPassword, 12);
      await db.insert(users).values({
        name: adminName,
        email: adminEmail.toLowerCase(),
        passwordHash,
        phone: adminPhone,
        isActive: true,
        roleId: adminRoleId,
      });
      console.log(`Admin user created: ${adminEmail}`);
    } else {
      console.log(`Admin user already exists: ${adminEmail}`);
    }
  }

  // 5. Seed Initial Home Nursing Services (only if services table is empty)
  const existingServices = await db.select().from(services).limit(1);
  if (existingServices.length === 0) {
    const initialServices = [
      {
        name: "زيارة تمريضية منزلية شاملة",
        slug: "home-nursing-visit",
        shortDescription: "رعاية تمريضية متكاملة في المنزل بإشراف ممرضين مرخصين.",
        description:
          "خدمة زيارة تمريضية منزلية متكاملة تشمل قياس العلامات الحيوية (الضغط، السكر، الحرارة، النبض، الأكسجين)، إعطاء الأدوية الموصوفة، وتقديم الرعاية التمريضية اللازمة للمريض في راحة منزله.",
        imageUrl: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=80",
        price: "250.00",
        duration: "60 دقيقة",
        details: [
          "قياس العلامات الحيوية بدقة",
          "إعطاء الحقن والمحاليل الوريدية",
          "تقرير تمريضي لحالة المريض",
          "الالتزام التام بمعايير التعقيم",
        ],
        isActive: true,
        isFeatured: true,
        isMostPopular: true,
        sortOrder: 1,
      },
      {
        name: "تضميد الجروح والعناية بالقدم السكري",
        slug: "wound-care-diabetic-foot",
        shortDescription: "غيار طبي معقم للجروح الجراحية وقرح الفراش والقدم السكري.",
        description:
          "عناية متخصصة ومعقمة للجروح بعد العمليات الجراحية، قرح الفراش، وحالات القدم السكري باستخدام أحدث المواد الطبية المعقمة لتسريع الالتئام ومنع العدوى.",
        imageUrl: "https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=900&q=80",
        price: "220.00",
        duration: "45 دقيقة",
        details: [
          "تنظيف وتطهير الجرح بأدوات معقمة",
          "استخدام ضمادات طبية حديثة",
          "متابعة تطور الالتئام",
          "إرشادات وقائية للمريض والأسرة",
        ],
        isActive: true,
        isFeatured: true,
        isMostPopular: true,
        sortOrder: 2,
      },
      {
        name: "تركيب المحاليل الوريدية والفيتامينات",
        slug: "iv-drip-therapy",
        shortDescription: "تركيب ومتابعة المحاليل الوريدية والمضادات الحيوية بالمنزل.",
        description:
          "خدمة تركيب الكانيولا وإعطاء المحاليل الوريدية العلاجية أو الفيتامينات والمضادات الحيوية وفق الوصفة الطبية، مع بقاء الممرض طوال فترة التسريب للاطمئنان على المريض.",
        imageUrl: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=900&q=80",
        price: "200.00",
        duration: "60 دقيقة",
        details: [
          "تركيب كانيولا آمن بدون ألم",
          "مراقبة العلامات الحيوية أثناء التسريب",
          "إزالة الكانيولا أو تثبيتها حسب الخطة",
        ],
        isActive: true,
        isFeatured: true,
        isMostPopular: true,
        sortOrder: 3,
      },
      {
        name: "رعاية كبار السن ومرافقة المرضى",
        slug: "elderly-care",
        shortDescription: "رعاية صحية وإنسانية متخصصة لكبار السن داخل المنزل.",
        description:
          "رعاية تمريضية مخصصة لكبار السن تشمل متابعة الأدوية اليومية، المساعدة في الحركة، فحص المؤشرات الحيوية، والوقاية من مضاعفات قلة الحركة.",
        imageUrl: "https://images.unsplash.com/photo-1581579438747-1dc8d17bbce4?auto=format&fit=crop&w=900&q=80",
        price: "380.00",
        duration: "4 ساعات",
        details: [
          "متابعة مواعيد الأدوية بدقة",
          "فحص الضغط والسكر بانتظام",
          "عناية بالنظافة الشخصية والراحة",
        ],
        isActive: true,
        isFeatured: true,
        isMostPopular: false,
        sortOrder: 4,
      },
      {
        name: "سحب عينات التحاليل الطبية من المنزل",
        slug: "home-lab-sampling",
        shortDescription: "سحب عينات الدم والبول بأمان ونقلها للمختبر المعتمد.",
        description:
          "خدمة سحب العينات المخبرية من المنزل بواسطة طاقم تمريضي محترف دون عناء الانتقال والانتظار، مع ضمان حفظ العينات ونقلها وفق المعايير الطبية.",
        imageUrl: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=900&q=80",
        price: "150.00",
        duration: "30 دقيقة",
        details: [
          "سحب عينات الدم بأدوات معقمة أحادية الاستخدام",
          "حفظ العينات في حافظات طبية مبردة",
          "مناسبة للأطفال وكبار السن",
        ],
        isActive: true,
        isFeatured: false,
        isMostPopular: true,
        sortOrder: 5,
      },
      {
        name: "العلاج الطبيعي والتأهيلي المنزلي",
        slug: "home-physiotherapy",
        shortDescription: "جلسات علاج طبيعي وتأهيل حركي بعد الإصابات والعمليات.",
        description:
          "جلسات علاج طبيعي وتأهيل حركي متخصصة في المنزل لحالات ما بعد الجراحة، الجلطات، آلام العمود الفقري، وتيبس المفاصل.",
        imageUrl: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=80",
        price: "320.00",
        duration: "50 دقيقة",
        details: [
          "تقييم حركي شامل للحالة",
          "تمارين تقوية وتأهيل مخصصة",
          "تخفيف الآلام وتحسين المرونة",
        ],
        isActive: true,
        isFeatured: false,
        isMostPopular: false,
        sortOrder: 6,
      },
    ];

    await db.insert(services).values(initialServices);
    console.log("Initial home nursing services seeded.");
  }

  console.log("Database seed completed successfully.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
