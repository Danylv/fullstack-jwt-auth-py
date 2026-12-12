import { FC, useContext, useState } from "react";
import { observer } from "mobx-react-lite";
import { Context } from "../index";

const LoginForm: FC = () => {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const { store } = useContext(Context);
  const emailError = store.errorFor("email");
  const passwordError = store.errorFor("password");

  return (
    <div className="card">
      <h1>Login</h1>
      <input
        onChange={(e) => setEmail(e.target.value)}
        value={email}
        type="text"
        placeholder="Email"
      />
      {emailError && <p className="error">{emailError}</p>}
      <input
        onChange={(e) => setPassword(e.target.value)}
        value={password}
        type="password"
        placeholder="Password"
      />
      {passwordError && <p className="error">{passwordError}</p>}
      {store.generalError && <p className="error">{store.generalError}</p>}
      <button onClick={() => store.login(email, password)}>Login</button>
      <button className="secondary" onClick={() => store.registration(email, password)}>
        Registration
      </button>
    </div>
  );
};

export default observer(LoginForm);
