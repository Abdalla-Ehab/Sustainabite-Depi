import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
    userId: { type: String, required: true, ref: 'User' },
    items:[{
        product: { type: String, required: true, ref: 'Product' },
        quantity: { type: Number, required: true },
        // Snapshot of product data at time of order to display even if Product is missing
        productSnapshot: {
            name: { type: String },
            offerPrice: { type: Number },
            image: { type: mongoose.Schema.Types.Mixed },
            category: { type: String }
        }
    }],
    amount: { type: Number, required: true },
    address: { type: String, required: true, ref: 'Address' },
        status: {type: String, default: 'Order placed'},
        paymentType: {type: String, required: true},
        isPaid: {type: Boolean, required: true, default: false},
        // Soft-delete fields used when a seller removes an order
        deleted: { type: Boolean, default: false },
        deletedBySeller: { type: Boolean, default: false },
        deletionReason: { type: String, default: null },
        deletedAt: { type: Date, default: null },
        deletedBy: { type: String, default: null },
},{ timestamps: true })

const Order = mongoose.models.Order || mongoose.model('Order', orderSchema)

export default Order;