import { useState } from "react";

function CheckoutPage() {
  const [holderName, setHolderName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [mm, setMm] = useState("MM");
  const [yy, setYy] = useState("YY");
  const [cvv, setCvv] = useState("");
  const [showBack, setShowBack] = useState(false);

  const maskedNumber = maskCardNumber(cardNumber);

  return (
    <div className="flex flex-col lg:flex-row justify-evenly items-center gap-8 py-20 px-6">
      {/* form */}
      <form className="flex flex-col bg-gradient-to-br from-[#3598cfde] to-[#0067ffba] p-9 h-auto rounded-[20px] w-full max-w-[360px]">
        <label className="mt-5 mb-2 font-bold text-white">Holder Name</label>
        <input
          type="text"
          placeholder="Name"
          required
          className="border-none p-2.5 rounded-[10px] text-lg"
          value={holderName}
          onChange={(e) => setHolderName(e.target.value)}
        />

        <label className="mt-5 mb-2 font-bold text-white">Card Number</label>
        <input
          type="password"
          maxLength={16}
          required
          placeholder="Card Number"
          className="border-none p-2.5 rounded-[10px] text-lg"
          value={cardNumber}
          onChange={(e) => setCardNumber(e.target.value)}
        />

        <label className="mt-5 mb-2 font-bold text-white">Expiration Date</label>
        <div className="flex gap-5">
          <select
            className="rounded-[10px] px-2 py-1.5"
            value={mm}
            onChange={(e) => setMm(e.target.value)}
          >
            {["MM", "01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12"].map(
              (m) => (
                <option key={m}>{m}</option>
              )
            )}
          </select>
          <select
            className="rounded-[10px] px-2 py-1.5"
            value={yy}
            onChange={(e) => setYy(e.target.value)}
          >
            {["YY", "20", "21", "22", "23", "24", "25", "26"].map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <label className="font-bold text-white flex items-center">cvv</label>
          <input
            type="text"
            maxLength={3}
            className="rounded-[10px] w-20"
            value={cvv}
            onChange={(e) => setCvv(e.target.value)}
            onMouseEnter={() => setShowBack(true)}
            onMouseLeave={() => setShowBack(false)}
            onFocus={() => setShowBack(true)}
            onBlur={() => setShowBack(false)}
          />
        </div>

        <input
          type="submit"
          value="submit"
          className="bg-[#0b29c3] mt-5 border-none rounded-[10px] text-white p-2.5 font-bold text-lg cursor-pointer"
        />
      </form>

      {/* card preview */}
      <div className="relative w-[380px] h-[240px] m-0 lg:mx-48 shrink-0" style={{ perspective: "1000px" }}>
        {/* front */}
        <div
          className={`absolute inset-0 bg-[#0a7cbb] rounded-[20px] p-5 text-white flex flex-col justify-between transition-transform duration-1000 ${
            showBack ? "" : ""
          }`}
          style={{
            transformStyle: "preserve-3d",
            backfaceVisibility: "hidden",
            transform: showBack ? "rotateY(180deg)" : "rotateY(0deg)",
          }}
        >
          <div className="flex justify-between items-center">
            <h3 className="font-bold">Card</h3>
            <h5 className="text-sm">Bank Name</h5>
          </div>
          <img src="/img/card.png" alt="" className="w-[50px]" />
          <h3 className="text-center text-xl tracking-widest font-bold">
            {maskedNumber || "###############"}
          </h3>
          <div className="flex justify-center gap-2 items-center text-sm">
            <span className="leading-none text-[12px] max-w-[30px]">valid thru</span>
            <span className="font-bold">{mm}</span>
            <span>/</span>
            <span className="font-bold">{yy}</span>
          </div>
          <h4 className="text-lg">{holderName || "CardHolder Name"}</h4>
        </div>

        {/* back */}
        <div
          className={`absolute inset-0 bg-[#0a7cbb] rounded-[20px] overflow-hidden transition-transform duration-1000`}
          style={{
            transformStyle: "preserve-3d",
            backfaceVisibility: "hidden",
            transform: showBack ? "rotateY(0deg)" : "rotateY(-180deg)",
          }}
        >
          <div className="absolute w-full h-[25%] bg-black top-[25px] block" />
          <div className="absolute w-[60%] h-[25%] bg-white top-[100px] right-0 block" />
          <span className="absolute top-[100px] left-5 text-black font-bold">
            {cvv || ""}
          </span>
        </div>
      </div>
    </div>
  );
}

function maskCardNumber(num: string): string {
  if (!num) return "";
  const visible = 4;
  const maskedLength = Math.max(0, num.length - visible * 2);
  const masked = "*".repeat(maskedLength);
  const first = num.slice(0, visible).replace(/(.{4})/g, "$1 ").trim();
  const mid = masked.replace(/(.{4})/g, "$1 ").trim();
  const last = num.slice(-visible).replace(/(.{4})/g, "$1 ").trim();
  return `${first} ${mid} ${last}`;
}

export default CheckoutPage;