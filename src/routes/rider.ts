import express from "express";
import { isAuth } from "../middlewares/isAuth.js";
import { acceptOrder, addRiderProfile, fetchMyCurrentOrder, fetchMyProfile, toggleRiderAvailibility, updateOrderStatus } from "../controllers/rider.js";
import uploadFile from "../middlewares/multer.js";

const route = express.Router();

route.post('/new', isAuth, uploadFile, addRiderProfile);
route.get('/myprofile',isAuth, fetchMyProfile);
route.patch('/toggle', isAuth, toggleRiderAvailibility);
route.post('/accept/:orderId', isAuth, acceptOrder);
route.get('/order/current', isAuth, fetchMyCurrentOrder);
route.put('/order/update/:orderId', isAuth, updateOrderStatus);

export default route;
