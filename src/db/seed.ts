import "dotenv/config";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "./index";
import {
  roles,
  permissions,
  rolePermissions,
  users,
  services,
  nurses,
  nurseServices,
  siteSettings,
} from "./schema";
import { SYSTEM_PERMISSIONS } from "../lib/permissions-constants";

async function seed() {
  console.log("Starting Nurse Now database seed...");

  // 1. Upsert Roles
  const roleDefs = [
    {
      name: "ADMIN",
      labelAr: "مدير النظام (Super Admin)",
      labelEn: "Super Admin",
      description: "يمتلك جميع الصلاحيات والتحكم الكامل في المنصة",
      isSystem: true,
    },
    {
      name: "BOOKING_MANAGER",
      labelAr: "مدير الحجوزات",
      labelEn: "Booking Manager",
      description: "إدارة الحجوزات والتقويم والعملاء وتعيين الممرضين",
      isSystem: true,
    },
    {
      name: "NURSE_MANAGER",
      labelAr: "مدير التمريض",
      labelEn: "Nurse Manager",
      description: "إدارة الممرضين والخدمات وجداول العمل",
      isSystem: true,
    },
    {
      name: "FINANCE_MANAGER",
      labelAr: "المدير المالي",
      labelEn: "Finance Manager",
      description: "مراجعة واعتماد مدفوعات Orange Cash والإحصائيات المالية",
      isSystem: true,
    },
    {
      name: "EMPLOYEE",
      labelAr: "موظف",
      labelEn: "Employee",
      description: "يتم تحديد صلاحياته من خلال مكتبة الصلاحيات",
      isSystem: true,
    },
    {
      name: "CUSTOMER",
      labelAr: "عميل",
      labelEn: "Customer",
      description: "حساب عميل لحجز الخدمات ومتابعة الطلبات",
      isSystem: true,
    },
  ];

  const roleMap = new Map<string, string>();
  for (const r of roleDefs) {
    const existing = await db.query.roles.findFirst({
      where: eq(roles.name, r.name),
    });
    if (existing) {
      await db
        .update(roles)
        .set({ labelAr: r.labelAr, labelEn: r.labelEn, updatedAt: new Date() })
        .where(eq(roles.id, existing.id));
      roleMap.set(r.name, existing.id);
    } else {
      const [inserted] = await db.insert(roles).values(r).returning();
      roleMap.set(r.name, inserted.id);
    }
  }

  // 2. Upsert System Permissions
  const permMap = new Map<string, string>();
  for (const p of SYSTEM_PERMISSIONS) {
    const existing = await db.query.permissions.findFirst({
      where: eq(permissions.code, p.code),
    });
    if (existing) {
      await db
        .update(permissions)
        .set({ nameAr: p.nameAr, nameEn: p.nameEn, module: p.module, updatedAt: new Date() })
        .where(eq(permissions.id, existing.id));
      permMap.set(p.code, existing.id);
    } else {
      const [inserted] = await db
        .insert(permissions)
        .values({
          code: p.code,
          nameAr: p.nameAr,
          nameEn: p.nameEn,
          module: p.module,
          description: p.description,
          isSystem: true,
        })
        .returning();
      permMap.set(p.code, inserted.id);
    }
  }

  // 3. Assign permissions to roles
  const adminRoleId = roleMap.get("ADMIN")!;
  for (const permId of permMap.values()) {
    await db
      .insert(rolePermissions)
      .values({ roleId: adminRoleId, permissionId: permId })
      .onConflictDoNothing();
  }

  const roleAssignments: Record<string, string[]> = {
    BOOKING_MANAGER: [
      "stats.view",
      "orders.view",
      "orders.create",
      "orders.edit",
      "orders.change_status",
      "nurses.view",
      "patients.view",
      "patients.view_details",
      "notifications.view",
    ],
    NURSE_MANAGER: [
      "stats.view",
      "nurses.view",
      "nurses.manage",
      "services.manage",
      "services.create",
      "services.edit",
      "orders.view",
      "notifications.view",
    ],
    FINANCE_MANAGER: [
      "stats.view",
      "payments.view",
      "payments.verify",
      "orders.view",
      "patients.view",
      "notifications.view",
    ],
  };

  for (const [roleName, codes] of Object.entries(roleAssignments)) {
    const rId = roleMap.get(roleName);
    if (!rId) continue;
    for (const code of codes) {
      const pId = permMap.get(code);
      if (!pId) continue;
      await db
        .insert(rolePermissions)
        .values({ roleId: rId, permissionId: pId })
        .onConflictDoNothing();
    }
  }

  // 4. Default Admin from env
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME || "مدير النظام";
  const adminPhone = process.env.ADMIN_PHONE || "01224274670";

  if (adminEmail && adminPassword) {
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
    }
  }

  // 5. Default Site Settings
  const defaultSettings = [
    { key: "orange_cash_wallet", value: "01224274670" },
    { key: "whatsapp_number", value: "01224274670" },
    { key: "default_language", value: "ar" },
    { key: "site_name", value: "Nurse Now" },
    { key: "support_email", value: "care@nursenow.eg" },
    { key: "city_ar", value: "الإسكندرية" },
    { key: "city_en", value: "Alexandria" },
  ];

  for (const s of defaultSettings) {
    await db
      .insert(siteSettings)
      .values(s)
      .onConflictDoNothing();
  }

  // 6. Seed or enrich Services with English titles & medical icons
  const existingServices = await db.select().from(services);
  if (existingServices.length === 0) {
    const initialServices = [
      {
        name: "زيارة تمريضية منزلية شاملة",
        nameEn: "Comprehensive Home Nursing Visit",
        slug: "home-nursing-visit",
        shortDescription: "رعاية تمريضية متكاملة في المنزل بإشراف ممرضين مرخصين.",
        shortDescriptionEn: "Complete home nursing care by licensed nurses.",
        description:
          "خدمة زيارة تمريضية منزلية متكاملة تشمل قياس العلامات الحيوية (الضغط، السكر، الحرارة، النبض، الأكسجين)، إعطاء الأدوية الموصوفة، وتقديم الرعاية التمريضية اللازمة للمريض في راحة منزله.",
        descriptionEn:
          "Full home nursing visit including vital signs monitoring, medication administration, and personalized bedside care in the comfort of your home.",
        imageUrl: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=80",
        iconName: "HeartPulse",
        price: "250.00",
        duration: "60 دقيقة",
        details: ["قياس العلامات الحيوية بدقة", "إعطاء الحقن والمحاليل", "تقرير تمريضي شامل"],
        isActive: true,
        isFeatured: true,
        isMostPopular: true,
        sortOrder: 1,
      },
      {
        name: "تضميد الجروح والعناية بالقدم السكري",
        nameEn: "Wound Care & Diabetic Foot Dressing",
        slug: "wound-care-diabetic-foot",
        shortDescription: "غيار طبي معقم للجروح الجراحية وقرح الفراش والقدم السكري.",
        shortDescriptionEn: "Sterile medical dressing for surgical wounds and diabetic foot care.",
        description:
          "عناية متخصصة ومعقمة للجروح بعد العمليات الجراحية، قرح الفراش، وحالات القدم السكري باستخدام أحدث المواد الطبية المعقمة لتسريع الالتئام ومنع العدوى.",
        descriptionEn:
          "Specialized sterile wound dressing for post-operative care, pressure ulcers, and diabetic foot management.",
        imageUrl: "https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=900&q=80",
        iconName: "ShieldPlus",
        price: "220.00",
        duration: "45 دقيقة",
        details: ["تنظيف وتطهير الجرح بأدوات معقمة", "استخدام ضمادات طبية حديثة", "متابعة تطور الالتئام"],
        isActive: true,
        isFeatured: true,
        isMostPopular: true,
        sortOrder: 2,
      },
      {
        name: "تركيب المحاليل الوريدية والفيتامينات",
        nameEn: "IV Drip & Infusion Therapy",
        slug: "iv-drip-therapy",
        shortDescription: "تركيب ومتابعة المحاليل الوريدية والمضادات الحيوية بالمنزل.",
        shortDescriptionEn: "Safe home IV cannulation and infusion monitoring.",
        description:
          "خدمة تركيب الكانيولا وإعطاء المحاليل الوريدية العلاجية أو الفيتامينات والمضادات الحيوية وفق الوصفة الطبية، مع بقاء الممرض طوال فترة التسريب للاطمئنان على المريض.",
        descriptionEn:
          "Professional IV cannula insertion and supervised administration of prescribed IV fluids, antibiotics, or vitamins at home.",
        imageUrl: "https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=900&q=80",
        iconName: "Syringe",
        price: "200.00",
        duration: "60 دقيقة",
        details: ["تركيب كانيولا آمن", "مراقبة العلامات الحيوية أثناء التسريب", "متابعة مستمرة"],
        isActive: true,
        isFeatured: true,
        isMostPopular: true,
        sortOrder: 3,
      },
      {
        name: "رعاية كبار السن ومرافقة المرضى",
        nameEn: "Elderly Home Care & Companionship",
        slug: "elderly-care",
        shortDescription: "رعاية صحية وإنسانية متخصصة لكبار السن داخل المنزل.",
        shortDescriptionEn: "Dedicated medical and personal support for seniors at home.",
        description:
          "رعاية تمريضية مخصصة لكبار السن تشمل متابعة الأدوية اليومية، المساعدة في الحركة، فحص المؤشرات الحيوية، والوقاية من مضاعفات قلة الحركة.",
        descriptionEn:
          "Compassionate nursing care for elderly patients including medication scheduling, mobility support, and regular vital checks.",
        imageUrl: "https://images.unsplash.com/photo-1581579438747-1dc8d17bbce4?auto=format&fit=crop&w=900&q=80",
        iconName: "UserCheck",
        price: "380.00",
        duration: "4 ساعات",
        details: ["متابعة مواعيد الأدوية بدقة", "فحص الضغط والسكر بانتظام", "عناية بالراحة والنظافة"],
        isActive: true,
        isFeatured: true,
        isMostPopular: false,
        sortOrder: 4,
      },
      {
        name: "سحب عينات التحاليل الطبية من المنزل",
        nameEn: "Home Lab Sample Collection",
        slug: "home-lab-sampling",
        shortDescription: "سحب عينات الدم بأمان ونقلها للمختبر المعتمد.",
        shortDescriptionEn: "Safe sterile home blood draw and sample transport.",
        description:
          "خدمة سحب العينات المخبرية من المنزل بواسطة طاقم تمريضي محترف دون عناء الانتقال والانتظار، مع ضمان حفظ العينات ونقلها وفق المعايير الطبية.",
        descriptionEn:
          "Professional at-home lab sample collection with sterile single-use tools and temperature-controlled transport.",
        imageUrl: "https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=900&q=80",
        iconName: "Activity",
        price: "150.00",
        duration: "30 دقيقة",
        details: ["أدوات معقمة أحادية الاستخدام", "حافظات طبية مبردة", "مناسبة للأطفال وكبار السن"],
        isActive: true,
        isFeatured: false,
        isMostPopular: true,
        sortOrder: 5,
      },
      {
        name: "العلاج الطبيعي والتأهيلي المنزلي",
        nameEn: "Home Physiotherapy & Rehabilitation",
        slug: "home-physiotherapy",
        shortDescription: "جلسات علاج طبيعي وتأهيل حركي بعد الإصابات والعمليات.",
        shortDescriptionEn: "Post-surgery and mobility rehabilitation sessions at home.",
        description:
          "جلسات علاج طبيعي وتأهيل حركي متخصصة في المنزل لحالات ما بعد الجراحة، الجلطات، آلام العمود الفقري، وتيبس المفاصل.",
        descriptionEn:
          "Personalized physiotherapy sessions at home for post-operative recovery, stroke rehabilitation, and joint mobility.",
        imageUrl: "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=900&q=80",
        iconName: "Stethoscope",
        price: "320.00",
        duration: "50 دقيقة",
        details: ["تقييم حركي شامل", "تمارين تقوية وتأهيل مخصصة", "تحسين المرونة وتخفيف الألم"],
        isActive: true,
        isFeatured: false,
        isMostPopular: false,
        sortOrder: 6,
      },
    ];
    await db.insert(services).values(initialServices);
  } else {
    // Enrich existing services with English names if missing
    const enMap: Record<string, { nameEn: string; iconName: string }> = {
      "home-nursing-visit": { nameEn: "Comprehensive Home Nursing Visit", iconName: "HeartPulse" },
      "wound-care-diabetic-foot": { nameEn: "Wound Care & Diabetic Foot Dressing", iconName: "ShieldPlus" },
      "iv-drip-therapy": { nameEn: "IV Drip & Infusion Therapy", iconName: "Syringe" },
      "elderly-care": { nameEn: "Elderly Home Care & Companionship", iconName: "UserCheck" },
      "home-lab-sampling": { nameEn: "Home Lab Sample Collection", iconName: "Activity" },
      "home-physiotherapy": { nameEn: "Home Physiotherapy & Rehabilitation", iconName: "Stethoscope" },
    };
    for (const svc of existingServices) {
      const meta = enMap[svc.slug];
      if (meta && !svc.nameEn) {
        await db
          .update(services)
          .set({
            nameEn: meta.nameEn,
            iconName: meta.iconName,
            shortDescriptionEn: svc.shortDescription || "",
            descriptionEn: svc.description,
          })
          .where(eq(services.id, svc.id));
      }
    }
  }

  // 7. Seed initial active Nurses if empty
  const existingNurses = await db.select().from(nurses).limit(1);
  if (existingNurses.length === 0) {
    const allSvcs = await db.select().from(services);
    const seedNurses = [
      {
        name: "أ. سارة محمود",
        nameEn: "Sara Mahmoud, RN",
        specialty: "رعاية تمريضية عامة وتضميد الجروح",
        specialtyEn: "General Nursing & Wound Care",
        description: "ممرضة مرخصة بخبرة 8 سنوات في الرعاية المنزلية والعناية بالجروح بعد العمليات الجراحية في الإسكندرية.",
        descriptionEn: "Licensed registered nurse with 8 years of experience in home healthcare and post-operative wound care in Alexandria.",
        photoUrl: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=600&q=80",
        phone: "01224274670",
        workingHours: "09:00 - 21:00",
        isAvailable: true,
        isActive: true,
      },
      {
        name: "أ. أحمد حسن",
        nameEn: "Ahmed Hassan, RN",
        specialty: "المحاليل الوريدية والرعاية الحرجة",
        specialtyEn: "IV Therapy & Critical Care",
        description: "أخصائي تمريض العناية المركزة والطوارئ، متخصص في تركيب المحاليل الوريدية وسحب العينات ومتابعة العلامات الحيوية.",
        descriptionEn: "ICU and emergency nursing specialist experienced in IV infusions, blood draws, and vital monitoring.",
        photoUrl: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=600&q=80",
        phone: "01224274670",
        workingHours: "10:00 - 22:00",
        isAvailable: true,
        isActive: true,
      },
      {
        name: "أ. مريم عادل",
        nameEn: "Mariam Adel, RN",
        specialty: "رعاية كبار السن والتأهيل المنزلي",
        specialtyEn: "Elderly Care & Home Rehabilitation",
        description: "ممرضة متخصصة في رعاية كبار السن ومتابعة الحالات المزمنة والقدم السكري بلطف واهتمام.",
        descriptionEn: "Dedicated nurse specializing in senior home care, chronic disease monitoring, and diabetic care.",
        photoUrl: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=600&q=80",
        phone: "01224274670",
        workingHours: "08:00 - 20:00",
        isAvailable: true,
        isActive: true,
      },
    ];

    const insertedNurses = await db.insert(nurses).values(seedNurses).returning();
    for (const nurse of insertedNurses) {
      for (const svc of allSvcs.slice(0, 4)) {
        await db
          .insert(nurseServices)
          .values({ nurseId: nurse.id, serviceId: svc.id })
          .onConflictDoNothing();
      }
    }
  }

  console.log("Nurse Now database seed completed.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
