export default function Layout({ children }) {
  return (
    <div className="min-h-dvh w-full bg-[#F3EFEA] flex justify-center">
      <div className="relative w-full max-w-[480px] min-h-dvh bg-[#FAF8F5] shadow-sm sm:shadow-xl sm:border-x sm:border-slate-200/70 flex flex-col">
        {children}
      </div>
    </div>
  );
}
