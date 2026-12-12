import env from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { loginUser, registerUser } from '../services/authService.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function getCookieOptions() {
  const isHttps = env.clientUrl.startsWith('https://');
  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    maxAge: SEVEN_DAYS_MS,
    path: '/',
  };
}

export const register = asyncHandler(async (req, res) => {
  const user = await registerUser(req.validatedBody);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: { user },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { token, user } = await loginUser(req.validatedBody);

  res.cookie('token', token, getCookieOptions());

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: { user },
  });
});

export const logout = asyncHandler(async (_req, res) => {
  const { maxAge: _maxAge, ...clearOptions } = getCookieOptions();
  res.clearCookie('token', clearOptions);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});
