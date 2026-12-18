import {Schema, Document, model, Types} from 'mongoose';

export interface IRiderTypes {
    userId: string,
    picture: string,
    phoneNumber: string,
    aadharNumber: string,
    drivingLicence: string,
    isVerified: boolean,
    location: {
        type: 'Point',
        coordinates: [number, number]
    },
    isAvailable: boolean,
    lastActiveAt: Date,
    createdAt: Date,
    updatedAt: Date
}

const schema = new Schema<IRiderTypes>({
    userId: {
        type: String,
        required: true,
        unique: true
    },
    picture: {
        type: String,
        required: true
    },
    phoneNumber: {
        type: String,
        required: true, 
        trim: true
    },
    aadharNumber: {
        type: String,
        required: true
    },
    drivingLicence: {
        type: String,
        required: true
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    location: {
        type:{
            type: String,
            default:'Point',
            enum: ['Point']
        },
        coordinates: {
            type: [Number],
            required: true
        }
    },
    isAvailable: {
        type: Boolean,
        default: false
    },
    lastActiveAt: {
        type: Date,
        default: Date.now
    }
},{
    timestamps: true
})

schema.index({location:'2dsphere'})

export default model('Rider',schema);