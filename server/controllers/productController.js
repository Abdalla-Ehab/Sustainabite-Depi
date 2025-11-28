import {v2 as cloudinary} from "cloudinary";
import Product from "../models/Product.js";

// Add Product : /api/product/add
export const addProduct = async(req, res)=>{
    try{
        let productData = JSON.parse(req.body.productData)

        const images = req.files || [];

        let imagesUrl = await Promise.all(
            images.map(async (item) => {
                let result = await cloudinary.uploader.upload(item.path, { resource_type: 'image' });
                return result.secure_url;
            })
        );

        await Product.create({ ...productData, image: imagesUrl });

        res.json({ success: true, message: "Product Added" });

    }catch(error){
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};



// Get Product : /api/product/list
export const productList = async (req, res) => {
    try {
        const products = await Product.find({});
        res.json({ success: true, products });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

// Delete product by id (seller)
export const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id) return res.json({ success: false, message: "Missing product id" });
        const prod = await Product.findByIdAndDelete(id);
        if (!prod) return res.json({ success: false, message: "Product not found" });
        return res.json({ success: true, message: "Product deleted" });
    } catch (error) {
        return res.json({ success: false, message: error.message });
    }
};


// Get Single Product : /api/product/id
export const productById = async (req, res) => {
    try {
        const { id } = req.query;
        const product = await Product.findById(id);
        return res.json({ success: true, product });
    } catch (error) {
        console.log(error.message);
        return res.json({ success: false, message: error.message });
    }
};


// change Product inStock : /api/product/stock
export const changeStock = async (req, res) => {
    try {
        const { id, inStock } = req.body;
        await Product.findByIdAndUpdate(id, { inStock });
        return res.json({ success: true, message: "Stock Updated" });
    } catch (error) {
        console.log(error.message);
        return res.json({ success: false, message: error.message });
    }
};

