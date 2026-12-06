import { FC, useContext, useEffect, useState } from "react";
import { observer } from "mobx-react-lite";
import { Context } from "../index";

const COOLDOWN_SECONDS = 30;

const ResendActivationButton: FC = () => {
  const { store } = useContext(Context);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timerId = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timerId);
  }, [secondsLeft]);

  const handleClick = () => {
    store.resendActivation();
    setSecondsLeft(COOLDOWN_SECONDS);
  };

  return (
    <button className="secondary" onClick={handleClick} disabled={secondsLeft > 0}>
      {secondsLeft > 0
        ? `Resend activation email (${secondsLeft}s)`
        : "Resend activation email"}
    </button>
  );
};

export default observer(ResendActivationButton);