import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import { connectToDb } from './config/db.js';
import riderRoutes from './routes/rider.js';
import { connectToRabbitmq } from './config/rabbitmq.js';
import { orderReadyConsumer } from './config/order.ready.consumer.js';

dotenv.config();

const app = express();

await connectToRabbitmq();
orderReadyConsumer();

app.use(cors());
app.use(express.json());

app.use('/api/rider', riderRoutes);

app.listen(process.env.PORT, async () => {
    await connectToDb();
    console.log(`Rider service running on port:${process.env.PORT}`)
})