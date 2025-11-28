import React, { useState, useEffect } from "react";
import { useAppContext } from "../context/AppContext";
import { useParams, Link } from "react-router-dom";
import { assets } from "../assets/assets";

const ProductDetails = () => {
  const { products, navigate, currency, addToCart } = useAppContext();
  const { id } = useParams();

  const product = products.find((item) => item._id === id);

  const [thumbnail, setThumbnail] = useState("");

  // Update thumbnail when product changes or id changes
  useEffect(() => {
    if (product?.image?.[0]) {
      setThumbnail(product.image[0]);
    }
  }, [product?.image, id]); // Proper dependencies

  const relatedProducts = products
    .filter(
      (item) =>
        item.category === product?.category && item._id !== product?._id
    )
    .slice(0, 5);

  if (!product) return null;

  return (
    <div className="mt-12">
      <p>
        <Link to={"/"}>Home</Link> /
        <Link to={"/products"}> Products</Link> /
        <Link to={`/products/${product.category.toLowerCase()}`}>
          {" "}
          {product.category}
        </Link>{" "}
        /
        <span className="text-primary"> {product.name}</span>
      </p>

      <div className="flex flex-col md:flex-row gap-16 mt-4">
        <div className="flex gap-3">
          <div className="flex flex-col gap-3">
            {product.image.map((image, index) => (
              <div
                key={index}
                onClick={() => setThumbnail(image)}
                className="border max-w-24 border-gray-500/30 rounded overflow-hidden cursor-pointer"
              >
                <img src={image} alt={`Thumbnail ${index + 1}`} />
              </div>
            ))}
          </div>

          <div className="border border-gray-500/30 max-w-100 rounded overflow-hidden">
            <img
              src={thumbnail}
              alt="Selected product"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="text-sm w-full md:w-1/2">
          <h1 className="text-3xl font-medium">{product.name}</h1>

          <div className="flex items-center gap-0.5 mt-1">
            {Array(5)
              .fill("")
              .map((_, i) => (
                <img
                  key={i}
                  src={i < 4 ? assets.star_icon : assets.star_dull_icon}
                  className="md:w-4 w-3.5"
                  alt=""
                />
              ))}
            <p className="text-base ml-2">(4)</p>
          </div>

          <div className="mt-6">
            <p className="text-gray-500/70 line-through">
              MRP:{currency} {product.price}
            </p>
            <p className="text-2xl font-medium">
              MRP: {currency} {product.offerPrice}
            </p>
            <span className="text-gray-500/70">(inclusive of all taxes)</span>
          </div>

          <p className="text-base font-medium mt-6">About Product</p>
          <ul className="list-disc ml-4 text-gray-500/70">
            {product.description.map((desc, index) => (
              <li key={index}>{desc}</li>
            ))}
          </ul>

          <div className="flex items-center mt-10 gap-4 text-base">
            <button
              onClick={() => addToCart(product._id)}
              className="w-full py-3.5 cursor-pointer font-medium bg-gray-100 text-gray-800/80 hover:bg-gray-200 transition"
            >
              Add to Cart
            </button>

            <button
              onClick={() => {
                addToCart(product._id);
                navigate("/cart");
              }}
              className="w-full py-3.5 cursor-pointer font-medium bg-primary text-white hover:bg-primary-dull transition"
            >
              Buy now
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center mt-20">
        <div className="flex flex-col items-end w-max">
          <p className="text-2xl font-medium uppercase">Related Products</p>
          <div className="w-20 h-0.5 bg-primary rounded-full"></div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mt-6">
          {relatedProducts
            .filter((product) => product.inStock)
            .map((product) => (
              <div
                key={product._id}
                onClick={() =>
                  navigate(`/products/${product.category}/${product._id}`)
                }
                className="cursor-pointer border border-gray-200 rounded-lg p-3 hover:shadow-md transition"
              >
                <img
                  src={product.image[0]}
                  alt={product.name}
                  className="w-full h-32 object-cover rounded"
                />
                <p className="text-sm font-medium mt-2">{product.name}</p>
                <p className="text-sm text-gray-600">
                  {currency}
                  {product.offerPrice}
                </p>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

export default ProductDetails;