import getUriData from "../config/dataUri.js";
import { AuthenticateRequest } from "../middlewares/isAuth.js";
import TryCatch from "../middlewares/TryCatch.js";
import axios from 'axios';
import Rider from "../model/rider.js";

export const addRiderProfile = TryCatch(async (req:AuthenticateRequest, res)=>{
    const user = req.user;
    if(!user){
        return res.status(401).json({
            message: 'Unauthorized'
        })
    }

    const file = req.file;
    if(!file){
        return res.status(400).json({
            message: 'file is required'
        })
    }

    const datauri = getUriData(file);
    if(!datauri.content){
        return res.status(400).json({
            message: 'datauri required for the file upload.'
        })
    }

    const {data: uploadedFile} = await axios.post(`${process.env.UTILS_SERVICE}/api/utils/upload`,{
        dataUri: datauri.content
    })

    const {phoneNumber, aadharNumber, latitude, longitude, drivingLicence} = req.body;

    if(!phoneNumber || !aadharNumber || !drivingLicence || latitude===undefined || longitude===undefined){
        return res.status(400).json({
            message: 'all field are required.'
        })
    }

    const existingProfile = await Rider.findOne({userId: user._id});
    if(existingProfile){
        return res.status(400).json({
            message: 'User profile already exist'
        })
    }

    const riderProfile = await Rider.create({
        userId: user._id,
        picture: uploadedFile.url,
        phoneNumber: phoneNumber,
        aadharNumber: aadharNumber,
        drivingLicence: drivingLicence,
        location: {
            type: 'Point',
            coordinates: [Number(longitude), Number(latitude)]
        }
    })

    res.status(201).json({
        message: 'rider profile created successfully',
        riderProfile
    })

})

export const fetchMyProfile = TryCatch(async (req:AuthenticateRequest, res) => {
    const user = req.user;
    if(!user){
        return res.status(401).json({
            message: 'Unauthorized'
        })
    }

    const riderProfile = await Rider.findOne({
        userId: user._id
    })

    if(!riderProfile){
        return res.status(404).json({
            message: 'No Profile found.'
        })
    }

    res.status(200).json(riderProfile);
})

export const toggleRiderAvailibility = TryCatch(async (req:AuthenticateRequest, res)=>{
    const user = req.user;
    if(!user){
        return res.status(401).json({
            message: 'Unauthorized'
        })
    }
    if(user.role!=='Rider'){
        return res.status(401).json({
            message: 'user must be rider.'
        })
    }

    const {isAvailable, latitude, longitude} = req.body;

    if(typeof isAvailable !== 'boolean'){
        return res.status(400).json({
            message: 'is Available must be boolean'
        })
    }

    if(latitude===undefined || longitude===undefined){
        return res.status(400).json({
            message: 'Location is required.'
        })
    }

    const riderProfile = await Rider.findOne({
        userId: user._id
    })

    if(!riderProfile){
        return res.status(404).json({
            message: 'No Profile found.'
        })
    }

    if(!riderProfile.isVerified){
        return res.status(400).json({
            message: 'Pfofile must be verified'
        })
    }

    riderProfile.isAvailable = isAvailable;
    riderProfile.location = {
        type: 'Point',
        coordinates: [Number(longitude), Number(latitude)]
    }
    riderProfile.lastActiveAt = new Date();

    await riderProfile.save();

    res.status(200).json({
        message: isAvailable ? 'Rider is online now' : 'Rider is offline now',
        riderProfile
    })
})

export const acceptOrder = TryCatch(async (req: AuthenticateRequest, res)=>{
    const riderUserId = req.user?._id;
    const {orderId} = req.params;

    if(!riderUserId){
        return res.status(401).json({
            message: 'Unauthorized. Please login.'
        })
    }

    const rider = await Rider.findOne({
        userId: riderUserId,
        isAvailable: true
    })

    if(!rider){
        return res.status(404).json({
            message: 'rider not found.'
        })
    }

    try{
        const {data} = await axios.put(`${process.env.RESTAURANT_SERVICE}/api/order/assign/rider`,{
            orderId: orderId,
            riderId: rider._id.toString(),
            riderName: rider.picture,
            riderPhone: rider.phoneNumber
        },{
            headers: {
                'x-internal-key': process.env.INTERNAL_SERVICE_KEY
            }
        })

        if(data.success){
            await Rider.findOneAndUpdate({
                userId: riderUserId,
                isAvailable: true
            },{
                $set: {isAvailable: false}
            },{
                new: true
            })

            res.json({
                message: 'Order accepted.'
            })
        }
    }
    catch(error){
        res.status(400).json({
            message: 'Order already taken.'
        })
    }
})

export const fetchMyCurrentOrder = TryCatch(async (req:AuthenticateRequest, res)=>{
    const riderUserId = req.user?._id;
    if(!riderUserId){
        return res.status(401).json({
            message: 'Unauthorized. Please login.'
        })
    }

    const rider = await Rider.findOne({
        userId: riderUserId,
        isAvailable: true
    })

    if(!rider){
        return res.status(404).json({
            message: 'rider not found.'
        })
    }

    try{
        const {data} = await axios.get(`${process.env.RESTAURANT_SERVICE}/api/order/current/rider?riderId=${rider._id}`,{
            headers: {
                'x-internal-key': process.env.INTERNAL_SERVICE_KEY
            }
        })

        return res.status(200).json({
            order: data
        })
    }
    catch(error){
        res.status(500).json({
            message: 'Internal server error',
            error
        })
    }
})

export const updateOrderStatus = TryCatch(async (req:AuthenticateRequest, res)=>{
    const riderUserId = req.user?._id;
    if(!riderUserId){
        return res.status(401).json({
            message: 'Unauthorized. Please login.'
        })
    }

    const rider = await Rider.findOne({
        userId: riderUserId
    })

    if(!rider){
        return res.status(404).json({
            message: 'rider not found.'
        })
    }

    const {orderId} = req.params;

    try{
        const {data} = await axios.put(`${process.env.RESTAURANT_SERVICE}/api/order/update/status/rider`,{
            orderId
        },{
            headers: {
                'x-internal-key': process.env.INTERNAL_SERVICE_KEY
            }
        })

        res.status(200).json({
            message: data.message
        })
    }
    catch(error){
        res.status(500).json({
            message: 'Internal server error',
            error
        })
    }
})