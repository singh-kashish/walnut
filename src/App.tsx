import Body from "./components/Body";
import Header from "./components/Header";
import "./styles.css";
const App = () => {
  return (
    <main className="flex flex-col items-center justify-center min-w-full">
      <Header />
      <Body/>
    </main>
  );
};

export default App;
