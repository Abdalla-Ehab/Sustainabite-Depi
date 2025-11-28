import { useEffect, useState } from "react";
import React from "react";
import { assets } from "../assets/assets";
import { useAppContext } from "../context/AppContext";
import toast from "react-hot-toast";

const InputField = ({ type, placeholder, name, handleChange, address }) => (
  <input
    type={type}
    placeholder={placeholder}
    name={name}
    onChange={handleChange}
    value={address[name]}
    required
    className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
  />
);

const AddAddress = () => {
  const {axios, user, navigate} = useAppContext();
  const [address, setAddress] = useState({
    firstName: "",
    lastName: "",
    email: "",
    street: "",
    city: "",
    state: "",
    zipcode: "",
    country: "",
    phone: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setAddress((prevAddress) => ({
      ...prevAddress,
      [name]: value,
    }));
  };

  const onSubmitHandler = async (e) => {
    e.preventDefault();
    try {
      // Map client-side camelCase fields to server-expected snake/lowercase fields
      const payloadAddress = {
        firstname: address.firstName || address.firstname || "",
        lastname: address.lastName || address.lastname || "",
        email: address.email,
        street: address.street,
        city: address.city,
        state: address.state,
        zipcode: address.zipcode,
        country: address.country,
        phone: address.phone,
      };

      const {data} = await axios.post('/api/address/add', { address: payloadAddress });
      if(data.success){
        toast.success(data.message)
        navigate('/cart')
      }else{
        toast.error(data.message)
      }
    } catch (error) {
        toast.error(error.message)
    }
  }

  useEffect(()=>{
    if (!user) {
      navigate('cart')
    }
  },[])

  return (
    <div className="mt-16 pb-16 flex flex-col md:flex-row justify-between gap-8">
      <div className="flex-1 max-w-md">
        <p className="text-2xl md:text-3xl text-gray-500">
          Add Shipping <span className="font-semibold text-primary">Address</span>
        </p>

        <form onSubmit={onSubmitHandler} className="space-y-4 mt-6 text-sm">
          <div className="flex gap-3">
            <InputField
              handleChange={handleChange}
              address={address}
              name="firstName"
              type="text"
              placeholder="First Name"
            />

            <InputField
              handleChange={handleChange}
              address={address}
              name="lastName"
              type="text"
              placeholder="Last Name"
            />
          </div>

          <InputField
            handleChange={handleChange}
            address={address}
            name="email"
            type="email"
            placeholder="Email address"
          />

          <InputField
            handleChange={handleChange}
            address={address}
            name="street"
            type="text"
            placeholder="Street"
          />

          <div className="flex gap-3">
            <InputField
              handleChange={handleChange}
              address={address}
              name="city"
              type="text"
              placeholder="City"
            />

            <InputField
              handleChange={handleChange}
              address={address}
              name="state"
              type="text"
              placeholder="State"
            />
          </div>

          <div className="flex gap-3">
            <InputField
              handleChange={handleChange}
              address={address}
              name="zipcode"
              type="text"
              placeholder="Zipcode"
            />

            <InputField
              handleChange={handleChange}
              address={address}
              name="country"
              type="text"
              placeholder="Country"
            />
          </div>

          <InputField
            handleChange={handleChange}
            address={address}
            name="phone"
            type="tel"
            placeholder="Phone"
          />

          <button 
            type="submit"
            className="w-full mt-6 bg-primary text-white py-3 rounded hover:bg-primary-dull transition cursor-pointer uppercase font-medium"
          >
            Save Address
          </button>
        </form>
      </div>

      <img
        className="w-full md:w-auto md:max-w-md object-contain"
        src={assets.add_address_iamge}
        alt="Add Address Illustration"
      />
    </div>
  );
};

export default AddAddress;