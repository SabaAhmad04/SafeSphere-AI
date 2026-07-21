import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import config from '../config/index.js';
import { User } from '../models/index.js';

const VALID_ROLES = ['safety_officer', 'plant_manager', 'control_room', 'worker'];

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    if (!user.isActive) {
      return res.status(401).json({ error: 'Account is deactivated. Contact your administrator.' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    user.lastLogin = new Date();
    await user.save();
    const token = jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, zone: user.zone },
    });
  } catch (error) {
    console.error('[Auth] Login error:', error.message);
    res.status(500).json({ error: 'Unable to process login. Please try again.' });
  }
};

export const demoLogin = async (req, res) => {
  try {
    const { role } = req.body;
    const roleEmails = {
      safety_officer: 'safety@safesphere.ai',
      plant_manager: 'manager@safesphere.ai',
      control_room: 'control@safesphere.ai',
      worker: 'worker@safesphere.ai',
    };
    const email = roleEmails[role] || roleEmails.safety_officer;
    let user = await User.findOne({ email });
    if (!user) {
      const bcryptHash = await bcrypt.hash('demo123', 10);
      user = await User.create({
        name: role.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        email,
        password: bcryptHash,
        role: role || 'safety_officer',
      });
    }
    const token = jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error('[Auth] Demo login error:', error.message);
    res.status(500).json({ error: 'Unable to process demo login. Please try again.' });
  }
};

export const getProfile = async (req, res) => {
  res.json({ user: req.user });
};

export const register = async (req, res) => {
  try {
    const { name, email, password, role, zone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }
    if (typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters' });
    }
    if (typeof email !== 'string' || !/\S+@\S+\.\S+/.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const finalRole = role || 'worker';
    if (!VALID_ROLES.includes(finalRole)) {
      return res.status(400).json({ error: `Invalid role. Must be one of: ${VALID_ROLES.join(', ')}` });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: finalRole,
      zone: zone || null,
    });

    const token = jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
    res.status(201).json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error('[Auth] Registration error:', error.message);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ error: messages.join('. ') });
    }
    if (error.code === 11000) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }
    res.status(500).json({ error: 'Unable to create account. Please try again.' });
  }
};
