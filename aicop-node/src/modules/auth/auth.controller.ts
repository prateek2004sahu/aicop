import { Request, Response } from 'express';
import { env } from '../../config/env';
import { authService } from './auth.service';

const REFRESH_COOKIE = 'aicop_refresh_token';

function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/auth',
  });
}

export const authController = {
  async login(req: Request, res: Response) {
    const { identifier, password } = req.body;
    const result = await authService.login(identifier, password, req);
    setRefreshCookie(res, result.refreshToken);
    res.json({ success: true, data: result });
  },

  async refresh(req: Request, res: Response) {
    const token = req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE];
    const result = await authService.refresh(token, req);
    setRefreshCookie(res, result.refreshToken);
    res.json({ success: true, data: result });
  },

  async logout(req: Request, res: Response) {
    const token = req.body?.refreshToken || req.cookies?.[REFRESH_COOKIE];
    await authService.logout(token, req);
    res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
    res.json({ success: true, message: 'Logged out successfully' });
  },

  async me(req: Request, res: Response) {
    const profile = await authService.getMe(req.user!.id);
    res.json({ success: true, data: profile });
  },

  async changePassword(req: Request, res: Response) {
    const { currentPassword, newPassword } = req.body;
    await authService.changePassword(req.user!.id, currentPassword, newPassword, req);
    res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
    res.json({ success: true, message: 'Password updated. Please sign in again.' });
  },
};
