#!/usr/bin/env node

/**
 * Feature Auto-Generator Script
 * Usage: node generate-feature.js <feature_name>
 * Example: node generate-feature.js payment
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const featureName = process.argv[2];

if (!featureName) {
  console.error("❌ Error: Feature name is required!");
  console.log("Usage: node generate-feature.js <feature_name>");
  console.log("Example: node generate-feature.js payment");
  process.exit(1);
}

const name = featureName.toLowerCase();
const PascalName = name.charAt(0).toUpperCase() + name.slice(1);

console.log(`🚀 Creating folders and starter files for feature: "${name}"...\n`);

function createFile(filePath, content = "") {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, content.trim() + "\n", "utf8");
    console.log(`  ✅ Created: ${path.relative(__dirname, filePath)}`);
  } else {
    console.log(`  ⚠️  Skipped (Already exists): ${path.relative(__dirname, filePath)}`);
  }
}

// ==========================================
// 1. BACKEND STRUCTURE GENERATION
// ==========================================
console.log("📦 [1/2] Generating Backend Structure...");

// Controller
createFile(
  path.join(__dirname, "Backend", "src", "controllers", `${name}.controller.js`),
  `
export async function get${PascalName}(req, res) {
  try {
    return res.status(200).json({ success: true, message: "${PascalName} fetched successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, err: error.message });
  }
}
`
);

// Model
createFile(
  path.join(__dirname, "Backend", "src", "models", `${name}.model.js`),
  `
import mongoose from "mongoose";

const ${name}Schema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

const ${name}Model = mongoose.model("${PascalName}", ${name}Schema);
export default ${name}Model;
`
);

// Routes
createFile(
  path.join(__dirname, "Backend", "src", "routes", `${name}.routes.js`),
  `
import { Router } from "express";
import { get${PascalName} } from "../controllers/${name}.controller.js";

const ${name}Router = Router();

${name}Router.get("/", get${PascalName});

export default ${name}Router;
`
);

// Service
createFile(
  path.join(__dirname, "Backend", "src", "services", `${name}.service.js`),
  `
// Business logic and external service integrations for ${name}
export async function process${PascalName}Data(data) {
  return data;
}
`
);

// Validator
createFile(
  path.join(__dirname, "Backend", "src", "validators", `${name}.validator.js`),
  `
import { body, validationResult } from "express-validator";

export function validate(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
}

export const ${name}Validator = [
  body("title").trim().notEmpty().withMessage("Title is required"),
  validate,
];
`
);

// ==========================================
// 2. FRONTEND STRUCTURE GENERATION
// ==========================================
console.log("\n🎨 [2/2] Generating Frontend Structure...");

// Page
createFile(
  path.join(__dirname, "Frontend", "src", "features", name, "pages", `${PascalName}.jsx`),
  `
import React from "react";
import { use${PascalName} } from "../hooks/use${PascalName}.js";

export default function ${PascalName}() {
  const { data, loading } = use${PascalName}();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <h1 className="text-3xl font-bold bg-gradient-to-r from-teal-400 to-cyan-400 bg-clip-text text-transparent">
        ${PascalName} Page
      </h1>
      <p className="text-slate-400 mt-2">Manage your ${name} feature here.</p>
    </div>
  );
}
`
);

// Component
createFile(
  path.join(__dirname, "Frontend", "src", "features", name, "components", `${PascalName}Card.jsx`),
  `
import React from "react";

export default function ${PascalName}Card({ item }) {
  return (
    <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 shadow-md">
      <h3 className="font-semibold text-lg">{item?.title || "${PascalName} Item"}</h3>
    </div>
  );
}
`
);

// Hook
createFile(
  path.join(__dirname, "Frontend", "src", "features", name, "hooks", `use${PascalName}.js`),
  `
import { useState, useEffect } from "react";
import { fetch${PascalName} } from "../service/${name}.api.js";

export function use${PascalName}() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const res = await fetch${PascalName}();
        setData(res);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return { data, loading };
}
`
);

// Service API
createFile(
  path.join(__dirname, "Frontend", "src", "features", name, "service", `${name}.api.js`),
  `
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:3000",
  withCredentials: true,
});

export async function fetch${PascalName}() {
  const res = await api.get("/api/${name}");
  return res.data;
}
`
);

// Redux Slice
createFile(
  path.join(__dirname, "Frontend", "src", "features", name, `${name}.slice.js`),
  `
import { createSlice } from "@reduxjs/toolkit";

const ${name}Slice = createSlice({
  name: "${name}",
  initialState: {
    items: [],
    loading: false,
    error: null,
  },
  reducers: {
    setItems: (state, action) => {
      state.items = action.payload;
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
  },
});

export const { setItems, setLoading, setError } = ${name}Slice.actions;
export default ${name}Slice.reducer;
`
);

console.log(`\n🎉 Success! Feature "${name}" folders & files created cleanly!`);
console.log(`👉 Next steps:`);
console.log(`   1. Mount route in Backend/src/app.js: \`app.use("/api/${name}", ${name}Router);\``);
console.log(`   2. Add route in Frontend/src/app/app.routes.jsx: \`{ path: "/${name}", element: <${PascalName} /> }\``);
