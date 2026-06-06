export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://192.168.1.100:3001';

export const ENDPOINTS = {
    login: `${API_BASE_URL}/auth/login`,
    checkIn: `${API_BASE_URL}/attendance/check-in`,
    checkOut: `${API_BASE_URL}/attendance/check-out`,
    generateQR: `${API_BASE_URL}/qr/generate`,
} as const;
