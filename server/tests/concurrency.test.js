import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../src/app.js';
import { ENV } from '../src/config/env.js';
import { User } from '../src/models/User.model.js';
import { Product } from '../src/models/Product.model.js';
import { Category } from '../src/models/Category.model.js';
import { Cart } from '../src/models/Cart.model.js';
import { Order } from '../src/models/Order.model.js';
import { Payment } from '../src/models/Payment.model.js';
import { calculateDeliveryFeeByDistance } from '../src/utils/deliveryPricing.js';

describe('Concurrency, Token Isolation & Delivery Pricing (50-100 Users)', () => {
  const testRunTag = `load_${Date.now()}`;
  let testProduct = null;
  let testCategory = null;

  beforeAll(async () => {
    testCategory = await Category.create({
      name: `LoadCat ${testRunTag}`,
      slug: `load-cat-${testRunTag}`,
      type: 'food',
      image: 'https://example.com/cat.jpg',
    });

    testProduct = await Product.create({
      name: `Load Pizza ${testRunTag}`,
      slug: `load-pizza-${testRunTag}`,
      description: 'Concurrency test item',
      type: 'food',
      unit: '1 plate',
      price: 110,
      discountPrice: 110,
      images: ['https://example.com/pizza.jpg'],
      category: testCategory._id,
      stock: 5000,
      isAvailable: true,
    });
  });

  afterAll(async () => {
    const users = await User.find({ email: { $regex: testRunTag } }).select('_id');
    const userIds = users.map((u) => u._id);
    await Order.deleteMany({ customer: { $in: userIds } });
    await Payment.deleteMany({ user: { $in: userIds } });
    await Cart.deleteMany({ user: { $in: userIds } });
    await User.deleteMany({ _id: { $in: userIds } });
    if (testProduct) await Product.deleteOne({ _id: testProduct._id });
    if (testCategory) await Category.deleteOne({ _id: testCategory._id });
  });

  test('100 concurrent user registrations & token generations produce 100 unique IDs and JWTs', async () => {
    const count = 100;
    const registerPromises = Array.from({ length: count }, (_, i) =>
      request(app)
        .post('/api/auth/register')
        .send({
          name: `Load User ${i}`,
          email: `${testRunTag}_user_${i}@example.com`,
          password: 'Password123!',
          role: 'customer',
        })
    );

    const responses = await Promise.all(registerPromises);
    const userIds = new Set();
    const accessTokens = new Set();
    const refreshTokens = new Set();

    for (let i = 0; i < count; i += 1) {
      expect(responses[i].status).toBe(201);
      const u = responses[i].body.data.user;
      userIds.add(u._id);
    }

    expect(userIds.size).toBe(count);

    // Verify 100 concurrent token generations in the same tick are all unique and isolated
    const createdUsers = await User.find({ email: { $regex: testRunTag } });
    expect(createdUsers.length).toBe(count);

    for (const userDoc of createdUsers) {
      const access = userDoc.generateAccessToken();
      const refresh = userDoc.generateRefreshToken();
      accessTokens.add(access);
      refreshTokens.add(refresh);

      const decoded = jwt.verify(access, ENV.JWT_ACCESS_SECRET);
      expect(decoded._id).toBe(userDoc._id.toString());
      expect(decoded.email).toBe(userDoc.email);
    }

    expect(accessTokens.size).toBe(count);
    expect(refreshTokens.size).toBe(count);
  }, 30000);

  test('50 concurrent COD checkouts succeed with unique orderNumbers and free first-order delivery', async () => {
    const count = 50;
    const users = await User.find({ email: { $regex: testRunTag } }).limit(count);
    expect(users.length).toBe(count);

    // Seed verified status, address (>5km away), and cart for all 50 users
    const prepPromises = users.map(async (u, idx) => {
      u.isEmailVerified = true;
      u.addresses = [
        {
          label: 'Home',
          recipientName: u.name,
          phone: '9876543210',
          street: `${idx} Test Street`,
          city: 'Jhansi',
          state: 'UP',
          pincode: '284301',
          coordinates: { type: 'Point', coordinates: [78.90, 25.60] }, // ~9km away
          isDefault: true,
        },
      ];
      await u.save({ validateBeforeSave: false });

      await Cart.create({
        user: u._id,
        items: [{ product: testProduct._id, quantity: 1, priceAtAddition: 110 }],
      });
    });

    await Promise.all(prepPromises);

    const orderPromises = users.map((u) => {
      const token = u.generateAccessToken();
      const addrId = u.addresses[0]._id.toString();
      return request(app)
        .post('/api/payments/create-cod-order')
        .set('Authorization', `Bearer ${token}`)
        .send({ addressId: addrId, deliverySlot: 'express' });
    });

    const orderResponses = await Promise.all(orderPromises);
    const orderIds = new Set();
    const orderNumbers = new Set();

    for (const res of orderResponses) {
      expect(res.status).toBe(201);
      const order = res.body.data.order;
      expect(order.totals.deliveryFee).toBe(0); // First order is free regardless of distance
      orderIds.add(order._id);
      orderNumbers.add(order.orderNumber);
    }

    expect(orderIds.size).toBe(count);
    expect(orderNumbers.size).toBe(count);
  }, 30000);

  test('Delivery pricing tiers match policy for first and subsequent orders', () => {
    expect(calculateDeliveryFeeByDistance(12, true, 150)).toBe(0);
    expect(calculateDeliveryFeeByDistance(0.8, false, 150)).toBe(20);
    expect(calculateDeliveryFeeByDistance(3.5, false, 150)).toBe(20);
    expect(calculateDeliveryFeeByDistance(5.0, false, 150)).toBe(20);
    expect(calculateDeliveryFeeByDistance(6.5, false, 150)).toBe(25);
    expect(calculateDeliveryFeeByDistance(7.0, false, 150)).toBe(25);
    expect(calculateDeliveryFeeByDistance(8.5, false, 150)).toBe(30);
    expect(calculateDeliveryFeeByDistance(4.0, true, 60)).toBe(20);
  });

  test('Unique mobile number enforcement & login via both Email and Mobile Number', async () => {
    const uniquePhone = `98${String(Date.now()).slice(-8)}`;
    const userA = await User.create({
      name: 'Phone Login User',
      email: `${testRunTag}_phonelogin@example.com`,
      phone: `+91${uniquePhone}`,
      password: 'Password123!',
      role: 'customer',
      isEmailVerified: true,
    });

    // Duplicate registration with same mobile number must fail with 409
    const dupRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Duplicate Phone User',
        email: `${testRunTag}_dupphone@example.com`,
        phone: uniquePhone,
        password: 'Password123!',
      });
    expect(dupRes.status).toBe(409);

    // Login via Email
    const emailLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ identifier: userA.email, password: 'Password123!' });
    expect(emailLoginRes.status).toBe(200);
    expect(emailLoginRes.body.data.user._id).toBe(userA._id.toString());

    // Login via 10-digit Mobile Number
    const phoneLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ identifier: uniquePhone, password: 'Password123!' });
    expect(phoneLoginRes.status).toBe(200);
    expect(phoneLoginRes.body.data.user._id).toBe(userA._id.toString());
  });
});
