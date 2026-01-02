import jsPDF from "jspdf";
import "jspdf-autotable";

const SlipDownloader = ({ name, entries }) => {
  const generatePDF = () => {
    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.text(`${name.toUpperCase()}'s Monthly Expense Slip`, 14, 22);

    const headers = [
      ["#", "Description", "Quantity", "Price/Item (₹)", "Amount (₹)", "Date"],
    ];

    const data = entries.map((entry, index) => [
      index + 1,
      entry.description,
      entry.quantity,
      entry.pricePerItem.toFixed(2),
      entry.amount.toFixed(2),
      entry.timestamp?.toDate().toLocaleDateString() || "",
    ]);

    // AutoTable options
    doc.autoTable({
      startY: 30,
      head: headers,
      body: data,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [22, 160, 133] },
    });

    // Calculate totals
    const totalQuantity = entries.reduce((sum, e) => sum + e.quantity, 0);
    const totalAmount = entries.reduce((sum, e) => sum + e.amount, 0);

    doc.text(
      `Total Items: ${totalQuantity} | Total Amount: ₹${totalAmount.toFixed(2)}`,
      14,
      doc.lastAutoTable.finalY + 10
    );

    // Save the PDF
    doc.save(`${name}_monthly_expense_slip.pdf`);
  };

  return (
    <button onClick={generatePDF} style={{ margin: "1rem 0", padding: "10px 20px" }}>
      Download Slip (PDF)
    </button>
  );
};

export default SlipDownloader;
