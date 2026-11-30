/**
 * FlowGrid Database Seeder
 * Creates sample data for development and testing.
 *
 * Run with: npm run seed
 *
 * Seed data:
 *  - 1 Platform Admin:   admin@flowgrid.com   / Admin@1234
 *  - 2 Customers:        alice@test.com        / Test@1234
 *                        bob@test.com          / Test@1234
 *  - 1 Organisation:     "City Sports Center"  (owned by alice)
 *  - bob as ORG_MEMBER of that org
 *  - 3 Resources:        Tennis Court (free)
 *                        Swimming Pool ($15/hr)
 *                        Conference Room ($25/hr)
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Organisation = require('../models/Organisation');
const OrganisationMember = require('../models/OrganisationMember');
const Resource = require('../models/Resource');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/flowgrid';

async function seed() {
  console.log('\n🌱 Starting FlowGrid seeder...\n');

  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB:', MONGO_URI);

  // ── Wipe existing data ──────────────────────────────────────────────────────
  await Promise.all([
    User.deleteMany({}),
    Organisation.deleteMany({}),
    OrganisationMember.deleteMany({}),
    Resource.deleteMany({}),
  ]);
  console.log('🧹 Cleared existing data\n');

  // ── Users ───────────────────────────────────────────────────────────────────
  const [adminPwd, alicePwd, bobPwd] = await Promise.all([
    bcrypt.hash('Admin@1234', 12),
    bcrypt.hash('Test@1234', 12),
    bcrypt.hash('Test@1234', 12),
  ]);

  const [admin, alice, bob] = await User.insertMany([
    {
      name: 'Platform Admin',
      email: 'admin@flowgrid.com',
      passwordHash: adminPwd,
      role: 'PLATFORM_ADMIN',
    },
    {
      name: 'Alice Johnson',
      email: 'alice@test.com',
      passwordHash: alicePwd,
      role: 'CUSTOMER',
    },
    {
      name: 'Bob Smith',
      email: 'bob@test.com',
      passwordHash: bobPwd,
      role: 'CUSTOMER',
    },
  ]);

  console.log('👤 Users created:');
  console.log(`   Platform Admin → admin@flowgrid.com / Admin@1234`);
  console.log(`   Alice (ORG_OWNER) → alice@test.com / Test@1234`);
  console.log(`   Bob (ORG_MEMBER) → bob@test.com / Test@1234\n`);

  // ── Organisation ────────────────────────────────────────────────────────────
  const org = await Organisation.create({
    name: 'City Sports Center',
    description:
      'A premier multi-sport facility offering courts, pools, and meeting rooms for the community.',
    ownerId: alice._id,
    status: 'ACTIVE',
    settings: {
      bookingApprovalRequired: true,
      maxBookingDurationHours: 4,
      advanceBookingDays: 30,
      cancellationPolicyHours: 24,
      waitlistEnabled: true,
    },
  });

  console.log(`🏢 Organisation created: "${org.name}" (${org._id})\n`);

  // ── Memberships ─────────────────────────────────────────────────────────────
  await OrganisationMember.insertMany([
    { organisationId: org._id, userId: alice._id, role: 'ORG_OWNER' },
    { organisationId: org._id, userId: bob._id, role: 'ORG_MEMBER' },
  ]);

  console.log('🤝 Memberships created:');
  console.log(`   Alice → ORG_OWNER`);
  console.log(`   Bob   → ORG_MEMBER\n`);

  // ── Resources ───────────────────────────────────────────────────────────────
  const resources = await Resource.insertMany([
    {
      organisationId: org._id,
      name: 'Tennis Court A',
      description:
        'Full-size outdoor tennis court with professional-grade surface. Equipment not included.',
      category: 'Sports',
      location: 'Block A, Ground Floor',
      pricePerHour: 0,
      isFree: true,
      status: 'AVAILABLE',
      capacity: 4,
    },
    {
      organisationId: org._id,
      name: 'Olympic Swimming Pool',
      description:
        '50-metre indoor heated pool with 8 lanes. Lifeguard on duty at all times.',
      category: 'Aquatics',
      location: 'Block B, Level 1',
      pricePerHour: 15,
      isFree: false,
      status: 'AVAILABLE',
      capacity: 20,
    },
    {
      organisationId: org._id,
      name: 'Conference Room 1',
      description:
        'Air-conditioned meeting room for up to 12 people. Projector, whiteboard, and video conferencing included.',
      category: 'Meeting Rooms',
      location: 'Block C, Level 2',
      pricePerHour: 25,
      isFree: false,
      status: 'AVAILABLE',
      capacity: 12,
    },
    {
      organisationId: org._id,
      name: 'Badminton Court 1',
      description:
        'Indoor badminton court with proper lighting and non-slip flooring.',
      category: 'Sports',
      location: 'Block A, Level 1',
      pricePerHour: 10,
      isFree: false,
      status: 'AVAILABLE',
      capacity: 4,
    },
    {
      organisationId: org._id,
      name: 'Yoga Studio',
      description:
        'Spacious yoga and fitness studio with mirrors, mats, and sound system.',
      category: 'Fitness',
      location: 'Block D, Level 1',
      pricePerHour: 20,
      isFree: false,
      status: 'AVAILABLE',
      capacity: 15,
    },
  ]);

  console.log('📦 Resources created:');
  resources.forEach((r) => {
    console.log(
      `   ${r.name} — ${r.isFree ? 'FREE' : `$${r.pricePerHour}/hr`} (${r.category})`
    );
  });

  console.log('\n✅ Seeding complete!\n');
  console.log('─────────────────────────────────────────');
  console.log('Quick test credentials:');
  console.log('  Admin:   admin@flowgrid.com / Admin@1234');
  console.log('  Org Owner (Alice): alice@test.com / Test@1234');
  console.log('  Customer (Bob):    bob@test.com   / Test@1234');
  console.log('─────────────────────────────────────────\n');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seeder failed:', err);
  mongoose.disconnect();
  process.exit(1);
});
