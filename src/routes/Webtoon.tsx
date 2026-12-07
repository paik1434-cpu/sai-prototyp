import { motion } from 'framer-motion';
import { ArrowLeft, BookOpen, House } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SaiMark, SaiWordmark } from '../components/SaiLogo';

/**
 * 사이 웹툰 보기 (#/webtoon).
 * 완성본이 나오면 public/webtoon/ 에 컷 이미지를 넣고 아래 CUTS 에 파일 이름을 순서대로 적으면
 * 위에서 아래로 이어지는 세로 스크롤 웹툰이 돼요. 비어 있으면 '준비 중' 화면이 나와요.
 */
const CUTS: string[] = ['01.jpg', '02.jpg', '03.jpg', '04.jpg'];
const src = (f: string) => `${import.meta.env.BASE_URL}webtoon/${f}`;
const ease = [0.22, 1, 0.36, 1] as const;

export default function Webtoon() {
  return (
    <div className="min-h-full bg-[#07080d] text-white">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-[#07080d]/90">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-4 px-5 py-3">
          <Link to="/" data-sfx="back" className="flex items-center gap-2 rounded-full px-3 py-2 text-[16px] font-bold text-white/75 transition hover:bg-white/10 hover:text-white">
            <ArrowLeft size={18} /> 홈
          </Link>
          <span className="flex items-center gap-2"><SaiMark size={28} animate={false} /><SaiWordmark size={20} /></span>
          <span className="flex items-center gap-1.5 text-[15px] font-bold text-white/60"><BookOpen size={16} /> 웹툰</span>
        </div>
      </header>

      {CUTS.length > 0 ? (
        <main className="mx-auto w-full max-w-[1100px] bg-white shadow-[0_0_60px_rgba(0,0,0,0.5)]">
          {CUTS.map((f, i) => (
            <img key={f} src={src(f)} alt={`웹툰 ${i + 1}번째 컷`} width={1320} height={1880} loading={i < 2 ? 'eager' : 'lazy'} decoding="async" className="block h-auto w-full select-none" draggable={false} />
          ))}
          <div className="flex justify-center bg-[#07080d] py-12">
            <Link to="/" className="flex items-center gap-2 rounded-full bg-[#C9B8F5] px-6 py-3 text-[17px] font-bold text-[#0E0F11]"><House size={18} /> 홈으로</Link>
          </div>
        </main>
      ) : (
        <motion.main initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease }}
          className="mx-auto flex min-h-[calc(100vh-64px)] max-w-[560px] flex-col items-center justify-center px-6 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-[24px] bg-[#C9B8F5]/15 text-[#C9B8F5]"><BookOpen size={36} /></span>
          <h1 className="mt-6 text-[30px] font-bold">웹툰을 준비하고 있어요</h1>
          <p className="mt-3 text-[17px] leading-relaxed text-white/65">완성되면 이 화면에서 바로 볼 수 있어요.</p>
          <Link to="/" className="mt-8 flex items-center gap-2 rounded-full bg-[#C9B8F5] px-6 py-3 text-[17px] font-bold text-[#0E0F11] transition active:scale-[0.97]"><House size={18} /> 홈으로</Link>
        </motion.main>
      )}
    </div>
  );
}
