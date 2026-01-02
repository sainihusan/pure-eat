// src/pages/UserPage.jsx
import { useParams } from "react-router-dom";
import EntryList from "../components/EntryList";
import InputForm from "../components/InputForm";

const UserPage = () => {
  const { name } = useParams();

  return (
    <div style={{ padding: "1rem" }}>
      <h1>{name.toUpperCase()}'s Page</h1>
      <InputForm prefillName={name} />
      <EntryList name={name} />
    </div>
  );
};

export default UserPage;
