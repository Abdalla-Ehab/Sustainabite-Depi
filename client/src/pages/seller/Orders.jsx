import React, { useEffect, useState } from "react";
import { useAppContext } from "../../context/AppContext";
import { assets, dummyOrders } from "../../assets/assets";
import toast from "react-hot-toast";

const Orders = () => {
  const { currency, axios } = useAppContext();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const { data } = await axios.get('/api/order/seller');
      if (data.success) {
        
       setOrders(data.orders);
        
      } else {
        toast.error(data.message);
        // Fallback to dummy data if API fails
        setOrders(dummyOrders);
      }
    } catch (error) {
      toast.error(error.message);
      // Fallback to dummy data if API fails
      setOrders(dummyOrders);
    } finally {
      setLoading(false);
    }
  };

  const deleteOrder = async (id) => {
    if (!confirm('Are you sure you want to delete this order?')) return;
    const reason = window.prompt('Please enter a reason for deleting this order:');
    if (reason === null) return; // user cancelled prompt
    if (reason.trim().length === 0) {
      toast.error('Deletion reason is required');
      return;
    }
    try {
      const { data } = await axios.delete(`/api/order/${id}`, { data: { reason } });
      if (data.success) {
        toast.success(data.message || 'Order deleted');
        fetchOrders();
      } else {
        toast.error(data.message || 'Failed to delete order');
      }
    } catch (error) {
      toast.error(error.message || 'Failed to delete order');
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  // Fixed: currency variable name
  const displayCurrency = currency || "$";

  if (loading) {
    return (
      <div className="flex-1 h-[95vh] flex items-center justify-center">
        <p>Loading orders...</p>
      </div>
    );
  }

  return (
    <div className="no-scrollbar flex-1 h-[95vh] overflow-y-scroll">
      <div className="md:p-10 p-4 space-y-4">
        <h2 className="text-lg font-medium">Orders List</h2>
        
        {orders.length === 0 ? (
          <div className="text-center py-10">
            <p className="text-gray-500">No orders found</p>
          </div>
        ) : (
          orders.map((order, index) => (
            <div
              key={order._id || index} // Fixed: better key using order ID
              className="flex flex-col md:items-center md:flex-row gap-5 justify-between p-5 max-w-4xl rounded-md border border-gray-300"
            >
              <div className="flex gap-5 max-w-80">
                <img
                  className="w-12 h-12 object-cover"
                  src={assets.box_icon}
                  alt="boxIcon"
                />
                <div>
                  {order.items && order.items.map((item, itemIndex) => (
                    <div key={itemIndex} className="flex flex-col">
                      <p className="font-medium">
                        {(item.product && item.product.name) || item.productSnapshot?.name || "Product name not available"} {" "}
                        <span className="text-primary">x {item.quantity}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="text-sm md:text-base text-black/60">
                {order.address ? (
                  <>
                    <p className="text-black/80">
                      {order.address.firstname} {order.address.lastname}
                    </p>
                    <p>
                      {order.address.street}, {order.address.city}
                    </p>
                    <p>
                      {order.address.state}, {order.address.zipcode},{" "}
                      {order.address.country}
                    </p>
                    <p>{order.address.phone}</p>
                  </>
                ) : (
                  <p>Address not available</p>
                )}
              </div>

              <p className="font-medium text-large my-auto">
                {displayCurrency}
                {order.amount}
              </p>

              <div className="flex flex-col text-sm md:text-base text-black/60">
                <p>Method: {order.paymentType}</p>
                <p>Date: {new Date(order.createdAt).toLocaleDateString()}</p>
                <p>Payment: {order.isPaid ? "Paid" : "Pending"}</p>
                <div className="mt-2">
                  <button onClick={() => deleteOrder(order._id)} className="text-red-600 hover:underline">Delete Order</button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Orders;