import { createContext } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import Store from "./store/store";
import "./index.css";

interface State {
  store: Store;
}

export const store = new Store();

export const Context = createContext<State>({
  store,
});

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Root element #root not found");

createRoot(rootElement).render(
  <Context.Provider value={{ store }}>
    <App />
  </Context.Provider>
);
