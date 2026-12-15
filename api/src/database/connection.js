import mongoose from "mongoose";

let configured = false;
let connectionState = "not_configured";

mongoose.connection.on("connected", () => {
  connectionState = "connected";
});

mongoose.connection.on("reconnected", () => {
  connectionState = "connected";
});

mongoose.connection.on("disconnected", () => {
  if (configured) connectionState = "disconnected";
});

mongoose.connection.on("error", () => {
  if (configured && mongoose.connection.readyState !== 1) {
    connectionState = "error";
  }
});

export async function connectDatabase(uri) {
  configured = Boolean(uri);

  if (!uri) {
    connectionState = "not_configured";
    console.info(
      "MONGODB_URI não configurada. A API está disponível, mas o MongoDB não foi conectado.",
    );
    return false;
  }

  connectionState = "connecting";
  mongoose.set("strictQuery", true);

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10_000,
    });
    connectionState = "connected";
    console.info("MongoDB Atlas conectado.");
    return true;
  } catch (error) {
    connectionState = "error";
    console.error("Falha ao conectar ao MongoDB Atlas.", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return false;
  }
}

export function getDatabaseStatus() {
  return {
    configured,
    connected:
      configured &&
      connectionState === "connected" &&
      mongoose.connection.readyState === 1,
    status: connectionState,
  };
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close(false);
  }
}
