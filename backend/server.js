import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";
import redis from "./config/redis.js";
import { startHoldSweeper } from "./services/holdSweeper.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    await redis.connect();
    startHoldSweeper();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error("Startup failed:", err.message);
    process.exit(1);
  }
};

startServer();