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

createRoot(document.getElementById("root")!).render(
  <Context.Provider value={{ store }}>
    <App />
  </Context.Provider>
);
