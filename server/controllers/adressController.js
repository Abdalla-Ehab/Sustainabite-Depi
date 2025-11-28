import Address from "../models/Address.js"


// Add Adress : /api/adress/add
export const addAddress = async (req, res) => {
    try {
        const { address } = req.body;
        const userId = req.userId || req.body.userId;
        await Address.create({ ...address, userId });
        return res.json({ success: true, message: 'Address added successfully' });
    } catch (error) {
        console.log(error.message);
        return res.json({ success: false, message: error.message });
    }
};

//Get Adress : /api/adress/get
export const getAddress = async (req, res) => {
    try {
        const userId = req.userId || req.body.userId;
        const addresses = await Address.find({ userId });
        return res.json({ success: true, addresses });
    } catch (error) {
        console.log(error.message);
        return res.json({ success: false, message: error.message });
    }
};