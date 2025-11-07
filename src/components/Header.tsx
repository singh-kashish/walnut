const Header = () => {
  return (
    <header className="flex justify-around items-center py-6 px-6 w-full bg-[rgba(24,24,24,0.7)] text-[#EDEDED] text-3xl mb-2 backdrop-blur-md shadow-[0_4px_20px_rgba(0,0,0,0.2)] z-50">
      <div className="leading-none">
        <span className="font-extralight">Wal</span>
        <span className="font-semibold">Nut</span>
      </div>

      <nav className="flex items-center gap-6 text-base">
        <button className="inline-flex items-center leading-none pb-[2px] border-b-2 border-green-300 font-normal hover:ease-in-out hover:opacity-100 hover:-translate-y-0.5">
          Home
        </button>
        <button className="inline-flex items-center leading-none pb-[2px] border-b-2 border-transparent hover:ease-in-out hover:opacity-100 hover:-translate-y-0.5 font-normal">
          Newsletter
        </button>
        <button className="bg-[#95ffd1] hover:shadow-lg hover:shadow-emerald-500/50 px-4  py-1 rounded-2xl font-normal text-black hover:ease-in-out hover:opacity-100 hover:-translate-y-0.5 transition-transform duration-300 ease-in-out transform
            hover:scale-110">
          Talk to us
        </button>
      </nav>
    </header>
  );
};

export default Header;
