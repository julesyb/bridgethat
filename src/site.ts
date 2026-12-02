/**
 * The address links are built on. On the web it is the address the app is open at, so a shared table link
 * always opens the same site the sharer is on; in the phone apps it is the public site.
 */
import { Platform } from 'react-native';

const PUBLIC_SITE = 'https://bridgethat.vercel.app';

export const SITE = Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.origin ? window.location.origin : PUBLIC_SITE;
