import Order from "../models/Order.js";
import Product from "../models/Product.js"; // Fixed: capitalized and consistent import
import mongoose from 'mongoose';
import stripe from "stripe";
import User from "../models/User.js";
import Address from "../models/Address.js";

// Place Order COD : /api/order/cod
export const placeOrderCOD = async (req, res) => {
    try {
        const { userId, items, address } = req.body;
        const uid = req.userId || userId;
        console.log('[placeOrderCOD] creating order for userId:', uid);
        if (!address || items.length === 0) {
            return res.json({ success: false, message: "Invalid data" });
        }

        // Build items array to save and calculate amount. Save a snapshot of
        // product details so the UI can render orders even if Product documents
        // are missing or if the client used dummy product ids.
        let amount = 0;
        const itemsToSave = [];
        for (const item of items) {
            let prodId = item.product;
            if (prodId && typeof prodId === 'object') prodId = prodId._id || prodId.id;

            let snapshot = {
                name: item.name ?? item.productName ?? null,
                offerPrice: item.price ?? item.offerPrice ?? 0,
                image: item.image ?? item.img ?? null,
                category: item.category ?? null,
            };

            if (prodId && mongoose.Types.ObjectId.isValid(String(prodId))) {
                const product = await Product.findById(String(prodId));
                if (product) {
                    // prefer authoritative DB values
                    snapshot = {
                        name: product.name,
                        offerPrice: product.offerPrice,
                        image: product.image,
                        category: product.category,
                    };
                    itemsToSave.push({ product: String(product._id), quantity: item.quantity, productSnapshot: snapshot });
                    amount += snapshot.offerPrice * item.quantity;
                    continue;
                }
            }

            // Fallback: use client-provided snapshot values
            itemsToSave.push({ product: String(prodId ?? ''), quantity: item.quantity, productSnapshot: snapshot });
            amount += (snapshot.offerPrice || 0) * item.quantity;
        }

        // Alternative using Promise.all for better performance:
        // const amount = await Promise.all(
        //     items.map(async (item) => {
        //         const product = await Product.findById(item.product);
        //         return product ? product.offerPrice * item.quantity : 0;
        //     })
        // ).then(prices => prices.reduce((acc, price) => acc + price, 0));

        // Add Tax Charge (2%)
        amount += Math.floor(amount * 0.02);

        const createdOrder = await Order.create({
            userId: uid,
            items: itemsToSave,
            amount,
            address,
            paymentType: "COD",
        });

        console.log('[placeOrderCOD] created order:', createdOrder?._id);
        return res.json({ success: true, message: "Order Placed Successfully", order: createdOrder });
    } catch (error) {
        return res.json({ success: false, message: error.message });
    }
};

// Place Order Stripe : /api/order/stripe
export const placeOrderStripe = async (req, res) => {
    try {
        const { userId, items, address } = req.body;
        const uid = req.userId || userId;
        console.log('[placeOrderStripe] creating order for userId:', uid);
        const { origin } = req.headers;

        if (!address || items.length === 0) {
            return res.json({ success: false, message: "Invalid data" });
        }

        let productData = []; // Fixed: changed from {} to [] since we're using push
        let amount = 0;
        const itemsToSave = [];

        // Calculate Amount Using Items - FIXED: using for loop instead of incorrect reduce
        for (const item of items) {
            let prodId = item.product;
            if (prodId && typeof prodId === 'object') prodId = prodId._id || prodId.id;

            if (prodId && mongoose.Types.ObjectId.isValid(String(prodId))) {
                const product = await Product.findById(String(prodId));
                if (product) {
                    productData.push({
                        name: product.name,
                        price: product.offerPrice,
                        quantity: item.quantity,
                    });
                    amount += product.offerPrice * item.quantity;
                    itemsToSave.push({ product: String(product._id), quantity: item.quantity, productSnapshot: {
                        name: product.name,
                        offerPrice: product.offerPrice,
                        image: product.image,
                        category: product.category,
                    }});
                    continue;
                }
            }

            // Fallback to client-provided values if product not found or id invalid
            const name = item.name ?? item.productName ?? 'Item';
            const price = item.price ?? item.offerPrice ?? 0;
            productData.push({ name, price, quantity: item.quantity });
            itemsToSave.push({ product: String(prodId ?? ''), quantity: item.quantity, productSnapshot: {
                name,
                offerPrice: price,
                image: item.image ?? null,
                category: item.category ?? null,
            }});
            amount += price * item.quantity;
        }

        // Add Tax Charge (2%)
        amount += Math.floor(amount * 0.02);

        const order = await Order.create({
            userId: uid,
            items: itemsToSave,
            amount,
            address,
            paymentType: "Online",
        });
        console.log('[placeOrderStripe] created order:', order?._id);

        // Stripe Gateway Initialize
        const stripeInstance = stripe(process.env.STRIPE_SECRET_KEY); // Fixed: removed 'new' since stripe is a function

        // Create line items for stripe
        const line_items = productData.map((item) => {
            return {
                price_data: {
                    currency: "usd",
                    product_data: {
                        name: item.name,
                    },
                    unit_amount: Math.floor(item.price + item.price * 0.02) * 100, // Fixed: added missing closing parenthesis
                },
                quantity: item.quantity,
            };
        });

        // Create session
        const session = await stripeInstance.checkout.sessions.create({
            line_items,
            mode: "payment",
            success_url: `${origin}/loader?next=my-orders`, // Fixed: added backticks for template literal
            cancel_url: `${origin}/cart`, // Fixed: added backticks for template literal
            metadata: {
                orderId: order._id.toString(),
                userId: uid,
            },
        });

        return res.json({ success: true, url: session.url });
    } catch (error) {
        return res.json({ success: false, message: error.message });
    }
};

// Stripe Webhooks : /api/order/webhook
export const stripeWebhooks = async (req, res) => { // Fixed: added req, res parameters
    const stripeInstance = stripe(process.env.STRIPE_SECRET_KEY); // Fixed: removed 'new'

    const sig = req.headers["stripe-signature"]; // Fixed: changed from request to req
    let event;

    try {
        event = stripeInstance.webhooks.constructEvent(
            req.body, // Fixed: changed from request to req
            sig,
            process.env.STRIPE_WEBHOOK_SECRET
        );
    } catch (error) {
        return res.status(400).send(`Webhook Error: ${error.message}`); // Fixed: added return and backticks
    }

    switch (event.type) { // Fixed: removed comma and fixed syntax
        case "payment_intent.succeeded": {
            const paymentIntent = event.data.object;
            const paymentIntentId = paymentIntent.id;

            const session = await stripeInstance.checkout.sessions.list({
                payment_intent: paymentIntentId,
            });

            const { orderId, userId } = session.data[0].metadata;
            await Order.findByIdAndUpdate(orderId, { isPaid: true }); // Fixed: changed ispaid to isPaid for consistency
            await User.findByIdAndUpdate(userId, { cartItems: {} });
            break;
        }
        case "payment_intent.payment_failed": {
            const paymentIntent = event.data.object;
            const paymentIntentId = paymentIntent.id;

            const session = await stripeInstance.checkout.sessions.list({
                payment_intent: paymentIntentId,
            });

            const { orderId } = session.data[0].metadata;
            await Order.findByIdAndDelete(orderId);
            break;
        }
        default:
            console.error(`Unhandled event type ${event.type}`); // Fixed: added backticks
            break;
    }
    res.json({ received: true }); // Fixed: changed from response to res
};

// Get Orders by User ID : /api/order/user
export const getUserOrders = async (req, res) => {
    try {
        const userId = req.userId || req.body.userId;
        console.log('[getUserOrders] userId:', userId);
        // Return all orders for the user so that recently-created online orders
        // (which may not be marked `isPaid` yet until webhook processing)
        // are visible immediately after checkout.
        // Use manual population to avoid Mongoose cast errors when orders include
        // development/dummy product ids that are not valid ObjectIds.
        const orders = await Order.find({ userId }).sort({ createdAt: -1 }).lean();

        // Manually populate items.product and address when ids are valid ObjectIds
        for (const ord of orders) {
            // Populate address if possible
            if (ord.address && mongoose.Types.ObjectId.isValid(String(ord.address))) {
                try {
                    const addr = await Address.findById(String(ord.address)).lean();
                    if (addr) ord.address = addr;
                } catch (e) {
                    // keep original value if lookup fails
                }
            }

            if (Array.isArray(ord.items)) {
                for (const it of ord.items) {
                    try {
                        const prodRef = it.product;
                        if (prodRef && mongoose.Types.ObjectId.isValid(String(prodRef))) {
                            const prod = await Product.findById(String(prodRef)).lean();
                            if (prod) {
                                it.product = prod;
                            } else {
                                // product id valid but not found in DB
                                it.product = null;
                            }
                        } else {
                            // Non-ObjectId product (e.g., dummy id or client-provided object)
                            // leave as-is so the client can render fallback details if present
                        }
                    } catch (e) {
                        // ignore and leave item.product as-is
                    }
                }
            }
        }

        console.log('[getUserOrders] orders count (after manual populate):', orders.length);
        res.json({ success: true, orders });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// Get All Orders ( for seller / admin) : /api/order/seller
export const getAllOrders = async (req, res) => {
    try {
        // Fetch orders and manually populate to avoid cast errors when orders
        // reference non-ObjectId product ids (e.g., dev/dummy ids).
        const orders = await Order.find({
            deleted: { $ne: true },
            $or: [{ paymentType: "COD" }, { isPaid: true }]
        }).sort({ createdAt: -1 }).lean();

        for (const ord of orders) {
            // Populate address when it's a valid ObjectId
            if (ord.address && mongoose.Types.ObjectId.isValid(String(ord.address))) {
                try {
                    const addr = await Address.findById(String(ord.address)).lean();
                    if (addr) ord.address = addr;
                } catch (e) {
                    // ignore
                }
            }

            if (Array.isArray(ord.items)) {
                for (const it of ord.items) {
                    try {
                        const prodRef = it.product;
                        if (prodRef && mongoose.Types.ObjectId.isValid(String(prodRef))) {
                            const prod = await Product.findById(String(prodRef)).lean();
                            if (prod) {
                                it.product = prod;
                            } else {
                                it.product = null;
                            }
                        } else {
                            // leave non-ObjectId product references as-is
                        }
                    } catch (e) {
                        // ignore
                    }
                }
            }
        }

        res.json({ success: true, orders });
    } catch (error) {
        res.json({ success: false, message: error.message });
    }
};

// Delete order by id (seller/admin)
export const deleteOrder = async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body || {};
        if (!id) return res.json({ success: false, message: 'Missing order id' });

        // Soft-delete: mark order as deleted and store reason so user can see it
        const update = {
            deleted: true,
            deletedBySeller: true,
            deletionReason: reason || 'Removed by seller',
            deletedAt: new Date(),
            status: 'Deleted by seller',
        };

        const order = await Order.findByIdAndUpdate(id, update, { new: true });
        if (!order) return res.json({ success: false, message: 'Order not found' });
        return res.json({ success: true, message: 'Order marked as deleted', order });
    } catch (error) {
        return res.json({ success: false, message: error.message });
    }
};