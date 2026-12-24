// Ödeme yöntemi metinleri (yalnız sunucu): kart, sanal POS anahtarları tanımlanınca yazılır; tanımlı değilken kart vaat edilmez.
import { cardProvider } from './payments/index.js';
import { PAY_TEXT } from './brand.js';

export const payText = () => (cardProvider() ? PAY_TEXT : 'Havale / EFT');
export const paySentence = () => (cardProvider() ? 'Kredi kartı ya da havale / EFT ile ödeyebilirsiniz.' : 'Ödemenizi havale / EFT ile yaparsınız.');
