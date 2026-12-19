import { parseOrderText, type ParseResult } from "./waParser";

export type { JenisPesan, ParseResult } from "./waParser";

/**
 * Titik ganti pembaca pesan. Saat ini berjalan sepenuhnya di browser (teks tidak dikirim ke mana pun).
 * Untuk memakai layanan AI tim, ganti isinya dengan panggilan POST /api/v1/ai/parse-order yang
 * mengembalikan bentuk `ParseResult`; UI tidak perlu diubah. Perbarui juga keterangan privasi
 * di PasteSheet karena teks pelanggan akan keluar dari HP.
 */
export type OrderParser = (teks: string, todayYmdWib: string) => Promise<ParseResult>;

export const parseOrder: OrderParser = async (teks, todayYmdWib) => parseOrderText(teks, todayYmdWib);
