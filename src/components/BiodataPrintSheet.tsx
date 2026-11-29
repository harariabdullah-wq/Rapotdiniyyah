import type { Kelas, MadrasahProfile, Santri } from '../types';
import { DefaultAttahiyyahEmblem } from './RapotSheet';

interface BiodataPrintSheetProps {
  santri: Santri;
  kelas: Kelas | undefined;
  madrasah: MadrasahProfile;
}

export function BiodataPrintSheet({ santri, kelas, madrasah }: BiodataPrintSheetProps) {
  return (
    <div className="p-0 max-w-full mx-auto text-black bg-white font-sans">
      <div className="relative text-center border-b-2 border-black pb-3 mb-5">
        <div className="absolute left-0 top-0 w-15 h-15 flex items-center justify-center">
          {madrasah.logoUrl ? (
            <img
              src={madrasah.logoUrl}
              alt={`Logo ${madrasah.nama}`}
              referrerPolicy="no-referrer"
              className="w-15 h-15 object-contain"
            />
          ) : (
            <DefaultAttahiyyahEmblem />
          )}
        </div>
        <div className="px-16">
          <p dir="rtl" className="font-amiri text-[22px] font-bold leading-tight">
            {madrasah.kopBaris1}
          </p>
          <p dir="rtl" className="font-amiri text-[26px] font-bold leading-tight">
            {madrasah.kopBaris2}
          </p>
          <p className="text-xs mt-1">Alamat : {madrasah.alamat}</p>
        </div>
      </div>

      <h2 className="text-center font-bold text-base underline mb-6 tracking-wide">
        KETERANGAN TENTANG DIRI SANTRI
      </h2>

      <table className="w-full text-sm leading-8">
        <tbody>
          <tr>
            <td className="w-56">1. Nama Lengkap</td>
            <td className="w-4">:</td>
            <td className="font-bold">{santri.nama}</td>
          </tr>
          <tr>
            <td>2. Nama Arab</td>
            <td>:</td>
            <td className="font-amiri text-base">{santri.namaArab || '-'}</td>
          </tr>
          <tr>
            <td>3. Nomor Daftar Qaid / NIS</td>
            <td>:</td>
            <td className="font-mono">{santri.nis}</td>
          </tr>
          <tr>
            <td>4. NISN</td>
            <td>:</td>
            <td className="font-mono">{santri.nisn || '-'}</td>
          </tr>
          <tr>
            <td>5. NIK</td>
            <td>:</td>
            <td className="font-mono">{santri.nik || '-'}</td>
          </tr>
          <tr>
            <td>6. Tempat, Tanggal Lahir</td>
            <td>:</td>
            <td>
              {santri.tmptLahir || '-'}, {santri.tglLahir || '-'}
            </td>
          </tr>
          <tr>
            <td>7. Jenis Kelamin</td>
            <td>:</td>
            <td>{santri.jk || '-'}</td>
          </tr>
          <tr>
            <td>8. Anak Ke</td>
            <td>:</td>
            <td>{santri.anakKe || 1}</td>
          </tr>
          <tr>
            <td>9. Kelas / Marhalah</td>
            <td>:</td>
            <td>{kelas ? kelas.nama : '-'}</td>
          </tr>
          <tr>
            <td>10. Tanggal Diterima</td>
            <td>:</td>
            <td>{santri.tglDiterima || '-'}</td>
          </tr>
          <tr>
            <td>11. Alamat Santri</td>
            <td>:</td>
            <td>{santri.alamat || '-'}</td>
          </tr>
          <tr>
            <td>12. Nama Ayah</td>
            <td>:</td>
            <td>
              {santri.namaAyah || '-'} {santri.kerjaAyah ? `(${santri.kerjaAyah})` : ''}
            </td>
          </tr>
          <tr>
            <td>13. Nama Ibu</td>
            <td>:</td>
            <td>
              {santri.namaIbu || '-'} {santri.kerjaIbu ? `(${santri.kerjaIbu})` : ''}
            </td>
          </tr>
          <tr>
            <td>14. Nama Wali</td>
            <td>:</td>
            <td>{santri.namaWali || '-'}</td>
          </tr>
          <tr>
            <td>15. No. Telepon / HP</td>
            <td>:</td>
            <td>{santri.noHp || '-'}</td>
          </tr>
        </tbody>
      </table>

      <div className="mt-12 flex justify-between items-end">
        <div className="w-28 h-36 border border-black flex items-center justify-center text-xs text-slate-500 overflow-hidden">
          {santri.foto ? (
            <img
              src={santri.foto}
              alt={`Pasfoto ${santri.nama}`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span>Pasfoto 3×4</span>
          )}
        </div>
        <div className="text-center text-sm w-64">
          <p>Tangerang, {madrasah.tglRapot}</p>
          <p className="font-bold mt-1">Kepala Madrasah Diniyyah</p>
          <div className="h-20 flex items-center justify-center my-1">
            {madrasah.ttdKepalaUrl && (
              <img
                src={madrasah.ttdKepalaUrl}
                alt={`Tanda tangan ${madrasah.kepalaIndo}`}
                referrerPolicy="no-referrer"
                className="max-h-full object-contain"
              />
            )}
          </div>
          <p className="font-bold underline">{madrasah.kepalaIndo}</p>
        </div>
      </div>
    </div>
  );
}
