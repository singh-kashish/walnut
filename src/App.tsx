import Body from "./components/Body";
import Header from "./components/Header";
import "./styles.css";
const App = () => {
  return (
    <div className="relative min-h-screen bg-[#181818]">
  {/* Grid overlay behind everything */}
  <div
    className="absolute inset-0 opacity-30 z-0
               [background-image:repeating-linear-gradient(0deg,rgba(255,255,255,0.25)_0_1px,transparent_1px_50px),repeating-linear-gradient(90deg,rgba(255,255,255,0.25)_0_1px,transparent_1px_50px)]
               [background-size:50px_50px] [background-position:0_0]"
  />
  {/* Your content above the grid */}
  <main className="relative z-10 min-h-screen w-full">
    <Header />
    <Body />
  </main>
</div>
  );
};

export default App;
