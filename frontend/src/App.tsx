import { FC, useContext, useEffect, useState } from "react";
import { observer } from "mobx-react-lite";
import LoginForm from "./components/LoginForm";
import { Context } from "./index";
import { IUser } from "./models/IUser";
import UserService from "./services/UserService";
import ResendActivationButton from "./components/ResendActivationButton";

const App: FC = () => {
  const { store } = useContext(Context);
  const [users, setUsers] = useState<IUser[]>([]);

  useEffect(() => {
    // The access token is stored in memory, so after the page loads,
    // we always try to restore the session using the refresh-cookie
    store.checkAuth();
  }, []);

  async function getUsers() {
    try {
      const response = await UserService.fetchUsers();
      setUsers(response.data);
    } catch (e) {
      console.log(e);
    }
  }

  if (store.isLoading) {
    return <div className="card">Loading...</div>;
  }

  if (!store.isAuth) {
    return <LoginForm />;
  }

  return (
    <div className="card">
      <h1>User authorized: {store.user.email}</h1>
      <p className={store.user.isActivated ? "ok" : "warn"}>
        {store.user.isActivated
          ? "Account verified via email"
          : "VERIFY YOUR ACCOUNT!\nLink has been sent to your email (without SMTP it will be in the backend console)"}
      </p>
      {!store.user.isActivated && <ResendActivationButton />}
      {store.notice && <p className="ok">{store.notice}</p>}
      {store.error && <p className="error">{store.error}</p>}
      <button onClick={() => store.logout()}>Log Out</button>
      <button onClick={getUsers}>Get registered users</button>
      {users.length > 0 && (
        <div className="users">
          {users.map((user) => (
            <div className="user" key={user.id}>
              {user.email}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default observer(App);