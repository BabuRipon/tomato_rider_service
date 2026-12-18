import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { connectToDb } from './config/db.js';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.listen(process.env.PORT, async () => {
    await connectToDb();
    console.log(`Rider service running on port:${process.env.PORT}`)
})