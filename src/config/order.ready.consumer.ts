import axios from 'axios';
import { getChannel } from './rabbitmq.js';
import Rider from '../model/rider.js';

export const orderReadyConsumer = async () => {
    const channel = getChannel();

    console.log(`starting to consume from ${process.env.ORDER_READY_QUEUE}`)
    channel.consume(process.env.ORDER_READY_QUEUE!, async (msg) => {
        if(!msg) return;

        try{
            console.log('Receive message: ', msg.content.toString());

            const event = JSON.parse(msg.content.toString());

            console.log('event type:', event.type);
            if(event.type !== 'ORDER_READY_FOR_RIDE'){
                console.log('skipping non-order-ready-for-ride event');
                channel.ack(msg);
                return ;
            }

            const {orderId, restaurantId, location} = event.data;
            
            console.log('Searching for rider near:', location);
            
            const riders = await Rider.find({
                isVerified: true,
                isAvailable: true,
                location: {
                    $near: {
                        $geometry: {
                            type: location.type,
                            coordinates: location.coordinates
                        },
                        $maxDistance: 200000
                    }
                }
            })

            console.log(`found ${riders.length} nearby riders`);
            if(riders.length===0){
                console.log('No rider available nearby.')
                channel.ack(msg);
                return;
            }

            for(let rider of riders){
                console.log(`Notifying rider userId: ${rider.userId}`);
                
                try{
                    await axios.post(`${process.env.REALTIME_SERVICE}/api/v1/internal/emit`,{
                        event: 'order:available',
                        room: `user:${rider.userId}`,
                        payload: {
                            orderId,
                            restaurantId
                        }
                    },{
                        headers:{
                            'x-internal-key': process.env.INTERNAL_SERVICE_KEY
                        }
                    });

                    console.log(`Notified rider ${rider.userId} successfully`)
                }
                catch(error){
                    console.log(`Failed to notify rider ${rider.userId}`)
                }
            }
            channel.ack(msg);
            console.log('message acknowledged')
        }
        catch(error){
            console.log(`Order ready consumer failed: ${error}`)
            channel.nack(msg, false, false)
        }
    } )
}