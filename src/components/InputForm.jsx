import { useState } from "react";
import { collection, addDoc, Timestamp, doc, setDoc } from "firebase/firestore";
import { db } from "../firebase";

// Example price list
const priceList = {
  dinner: 70,
  lunch: 75,
  breakfast: 60,
};

const InputForm = ({ prefillName = "" }) => {
  const [input, setInput] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    let name = prefillName;
    let quantity, description;

    if (!prefillName) {
      // Expecting format: "rohan 2 dinner"
      const parts = input.trim().split(" ");
      if (parts.length < 3) {
        alert("Format should be: 'username quantity item'");
        return;
      }
      name = parts[0].toLowerCase();
      quantity = parseInt(parts[1]);
      description = parts.slice(2).join(" ").toLowerCase();
    } else {
      // Expecting format: "2 dinner"
      const parts = input.trim().split(" ");
      if (parts.length < 2) {
        alert("Format should be: 'quantity item'");
        return;
      }
      quantity = parseInt(parts[0]);
      description = parts.slice(1).join(" ").toLowerCase();
    }

    if (!name || isNaN(quantity) || quantity <= 0) {
      alert("Invalid name or quantity");
      return;
    }

    const pricePerItem = priceList[description] ?? 0;
    const amount = quantity * pricePerItem;

    try {
      await addDoc(collection(db, name), {
        quantity,
        description,
        amount,
        timestamp: Timestamp.now(),
      });

      // Add user in 'users' collection if not exists
      await setDoc(doc(db, "users", name), { exists: true }, { merge: true });

      setInput("");
      alert("Entry added successfully!");
    } catch (error) {
      console.error("Error adding document:", error);
      alert("Error adding entry.");
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ marginBottom: "1rem" }}>
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder={
          prefillName
            ? "e.g. 2 dinner"
            : "e.g. rohan 2 dinner"
        }
        style={{ padding: "10px", width: "70%" }}
      />
      <button type="submit" style={{ padding: "10px" }}>
        Add
      </button>
    </form>
  );
};

export default InputForm;
