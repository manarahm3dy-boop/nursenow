import "dotenv/config";
import { neon } from "@neondatabase/serverless";

async function upgrade() {
  const sql = neon(process.env.DATABASE_URL!);
  console.log("Applying schema upgrade to Neon PostgreSQL...");

  // 1. Enum updates
  await sql`ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'NURSE_ASSIGNED';`;
  await sql`
    DO $$ BEGIN
      CREATE TYPE payment_status AS ENUM ('PENDING', 'UNDER_REVIEW', 'PAID', 'REJECTED', 'REFUNDED');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `;

  // 2. Column additions to existing tables
  await sql`ALTER TABLE roles ADD COLUMN IF NOT EXISTS label_en varchar(120);`;
  await sql`ALTER TABLE permissions ADD COLUMN IF NOT EXISTS name_en varchar(150);`;

  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS address text;`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS preferred_language varchar(8) NOT NULL DEFAULT 'ar';`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token_hash varchar(128);`;
  await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token_expires_at timestamptz;`;

  await sql`ALTER TABLE services ADD COLUMN IF NOT EXISTS name_en varchar(200);`;
  await sql`ALTER TABLE services ADD COLUMN IF NOT EXISTS short_description_en text;`;
  await sql`ALTER TABLE services ADD COLUMN IF NOT EXISTS description_en text;`;
  await sql`ALTER TABLE services ADD COLUMN IF NOT EXISTS icon_name varchar(64) NOT NULL DEFAULT 'HeartPulse';`;

  // 3. New tables
  await sql`
    CREATE TABLE IF NOT EXISTS nurses (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name varchar(200) NOT NULL,
      name_en varchar(200),
      specialty varchar(200) NOT NULL,
      specialty_en varchar(200),
      description text NOT NULL,
      description_en text,
      photo_url text,
      phone varchar(32),
      working_hours varchar(120) NOT NULL DEFAULT '09:00 - 21:00',
      is_available boolean NOT NULL DEFAULT true,
      is_active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      deleted_at timestamptz
    );
  `;
  await sql`CREATE INDEX IF NOT EXISTS nurses_active_idx ON nurses(is_active);`;
  await sql`CREATE INDEX IF NOT EXISTS nurses_available_idx ON nurses(is_available);`;

  await sql`
    CREATE TABLE IF NOT EXISTS nurse_services (
      nurse_id uuid NOT NULL REFERENCES nurses(id) ON DELETE CASCADE,
      service_id uuid NOT NULL REFERENCES services(id) ON DELETE CASCADE,
      created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (nurse_id, service_id)
    );
  `;

  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES users(id) ON DELETE SET NULL;`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS nurse_id uuid REFERENCES nurses(id) ON DELETE SET NULL;`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method varchar(32) NOT NULL DEFAULT 'ORANGE_CASH';`;
  await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status payment_status NOT NULL DEFAULT 'PENDING';`;
  await sql`CREATE INDEX IF NOT EXISTS orders_user_id_idx ON orders(user_id);`;
  await sql`CREATE INDEX IF NOT EXISTS orders_nurse_id_idx ON orders(nurse_id);`;
  await sql`CREATE INDEX IF NOT EXISTS orders_payment_status_idx ON orders(payment_status);`;
  await sql`CREATE INDEX IF NOT EXISTS orders_scheduled_at_idx ON orders(scheduled_at);`;

  await sql`
    CREATE TABLE IF NOT EXISTS payments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      user_id uuid REFERENCES users(id) ON DELETE SET NULL,
      method varchar(32) NOT NULL DEFAULT 'ORANGE_CASH',
      wallet_number_snapshot varchar(32) NOT NULL,
      amount numeric(10, 2) NOT NULL,
      transaction_reference varchar(120) NOT NULL,
      receipt_url text NOT NULL,
      status payment_status NOT NULL DEFAULT 'UNDER_REVIEW',
      admin_note text,
      reviewed_by_id uuid REFERENCES users(id) ON DELETE SET NULL,
      reviewed_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `;
  await sql`CREATE INDEX IF NOT EXISTS payments_order_id_idx ON payments(order_id);`;
  await sql`CREATE INDEX IF NOT EXISTS payments_status_idx ON payments(status);`;
  await sql`CREATE INDEX IF NOT EXISTS payments_created_at_idx ON payments(created_at);`;

  await sql`
    CREATE TABLE IF NOT EXISTS notifications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id uuid REFERENCES users(id) ON DELETE CASCADE,
      type varchar(64) NOT NULL,
      title_ar varchar(200) NOT NULL,
      title_en varchar(200) NOT NULL,
      message_ar text NOT NULL,
      message_en text NOT NULL,
      link varchar(255),
      is_read boolean NOT NULL DEFAULT false,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `;
  await sql`CREATE INDEX IF NOT EXISTS notifications_user_id_idx ON notifications(user_id);`;
  await sql`CREATE INDEX IF NOT EXISTS notifications_is_read_idx ON notifications(is_read);`;
  await sql`CREATE INDEX IF NOT EXISTS notifications_created_at_idx ON notifications(created_at);`;

  await sql`
    CREATE TABLE IF NOT EXISTS site_settings (
      key varchar(100) PRIMARY KEY,
      value text NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `;

  console.log("Schema upgrade applied successfully!");
}

upgrade()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Upgrade failed:", err);
    process.exit(1);
  });
