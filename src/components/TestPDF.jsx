import jsPDF from "jspdf";
import autoTable from "jspdf-autotable"; // ✅ correct way

const TestPDF = () => {
  const downloadPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Test Slip", 20, 20);

    doc.autoTable({
      startY: 30,
      head: [["#", "Item", "Qty", "Price"]],
      body: [
        [1, "Milk", 2, "₹50"],
        [2, "Dinner", 1, "₹100"],
      ],
    });

    doc.text("Total: ₹150", 20, doc.lastAutoTable.finalY + 10);

    doc.save("test_slip.pdf");
  };

  return (
    <button onClick={downloadPDF} style={{ padding: "10px 20px" }}>
      📄 Download Test PDF
    </button>
  );
};

export default TestPDF;
