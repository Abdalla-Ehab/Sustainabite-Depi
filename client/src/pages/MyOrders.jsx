// import React, { useEffect, useState, useCallback } from 'react';
// import { useAppContext } from '../context/AppContext';

// const MyOrders = () => {
//   const [myOrders, setMyOrders] = useState([]);
//   const [lastResponse, setLastResponse] = useState(null);
//   const { currency, axios, user } = useAppContext();

//   // Wrap in useCallback to stabilize the function reference
//   const fetchMyOrders = useCallback(async () => {
//     try {
//       const { data } = await axios.get('/api/order/user');
//       console.log('[MyOrders] /api/order/user response:', data);
//       setLastResponse(data);
//       if (data.success) {
//         setMyOrders(data.orders || []);
//       }
//     } catch (error) {
//       console.error('fetchMyOrders error:', error);
//       setMyOrders([]);
//     }
//   }, [axios]);

//   useEffect(() => {
//     if (user) {
//        fetchMyOrders();
//     }
//   }, [user ,fetchMyOrders]);

//   return (
//     <div className="mt-16 pb-16">
//       {/* Debug: show last API response when troubleshooting orders */}
//       {lastResponse && (
//         <div className="mb-6 p-3 bg-yellow-50 border border-yellow-200 text-sm text-yellow-800 rounded">
//           <strong>Debug /api/order/user response:</strong>
//           <pre className="whitespace-pre-wrap max-h-48 overflow-auto">{JSON.stringify(lastResponse, null, 2)}</pre>
//         </div>
//       )}
//       <div className="flex flex-col items-end w-max mb-8">
//         <p className="text-2xl font-medium uppercase">my orders</p>
//         <div className="w-20 h-0.5 bg-primary rounded-full"></div>
//       </div>

//       {(myOrders || []).map((order, index) => (
//         <div
//           key={index}
//           className="border border-gray-300 rounded-lg mb-10 p-4 max-w-4xl"
//         >
//           {order?.deleted && (
//             <div className="mb-3 p-3 bg-red-50 border border-red-200 text-red-700 rounded">
//               <strong>Notice:</strong> This order was removed by the seller.
//               {order.deletionReason && (
//                 <div className="mt-1">Reason: {order.deletionReason}</div>
//               )}
//               {order.deletedAt && (
//                 <div className="mt-1 text-sm text-gray-500">Removed on: {new Date(order.deletedAt).toLocaleString()}</div>
//               )}
//             </div>
//           )}
//             <p className="flex justify-between md:items-center text-gray-400 md:font-medium max-md:flex-col">
//             <span>OrderId: {order._id}</span>

//             <span>Payment: {order.paymentType}</span>

//             <span>
//               Total Amount: {currency} {order.amount}
//             </span>
//           </p>

//           {(order.items || []).map((item, i) => (
//             <div
//               key={i}
//               className={`relative bg-white text-gray-500/70 ${
//                 order.items.length !== i + 1 && 'border-b'
//               } border-gray-300 flex flex-col md:flex-row md:items-center justify-between p-4 py-5 md:gap-16 w-full`}
//             >
//               <div className="flex items-center mb-4 md:mb-0">
//                 <div className="bg-primary/10 p-4 rounded-lg">
//                   <img
//                     src={
//                       (item.product && item.product.image)
//                         ? (Array.isArray(item.product.image) ? item.product.image[0] : item.product.image)
//                         : (item.productSnapshot?.image ? (Array.isArray(item.productSnapshot.image) ? item.productSnapshot.image[0] : item.productSnapshot.image) : '')
//                     }
//                     alt={item.product?.name || item.productSnapshot?.name || ''}
//                     className="w-16 h-16"
//                   />
//                 </div>

//                 <div className="ml-4">
//                   <h2 className="text-xl font-medium text-gray-800">
//                     {item.product?.name || item.productSnapshot?.name || 'Product name not available'}
//                   </h2>
//                   <p>Category: {item.product?.category || item.productSnapshot?.category || 'N/A'}</p>
//                 </div>
//               </div>

//               <div className="flex flex-col justify-center md:ml-8 mb-4 md:mb-0">
//                 <p>Quantity: {item.quantity}</p>
//                 <p>Status: {order?.status}</p>
//                 <p>Date: {order?.createdAt ? new Date(order.createdAt).toLocaleDateString() : ''}</p>
//               </div>

//               <div>
//                 <p className="text-primary text-lg font-medium">
//                   Amount: {currency}
//                   {((item.product?.offerPrice ?? item.productSnapshot?.offerPrice) || 0) * (item.quantity || 0)}
//                 </p>
//               </div>
//             </div>
//           ))}
//         </div>
//       ))}
//     </div>
//   );
// };

// export default MyOrders;



import React, { useEffect, useState } from 'react';
import { useAppContext } from '../context/AppContext';

const MyOrders = () => {
  const [myOrders, setMyOrders] = useState([]);
  const [lastResponse, setLastResponse] = useState(null);
  const { currency, axios, user } = useAppContext();

  useEffect(() => {
    if (!user) return;

    let isMounted = true;

    const fetchMyOrders = async () => {
      try {
        const { data } = await axios.get('/api/order/user');
        console.log('[MyOrders] /api/order/user response:', data);

        if (!isMounted) return;

        setLastResponse(data);
        if (data.success) {
          setMyOrders(data.orders || []);
        }
      } catch (error) {
        console.error('fetchMyOrders error:', error);
        if (isMounted) setMyOrders([]);
      }
    };

    fetchMyOrders();

    return () => {
      isMounted = false;
    };
  }, [user, axios]);

  return (
    <div className="mt-16 pb-16">
      {/* Debug: show last API response when troubleshooting orders */}
      {/* {lastResponse && (
        <div className="mb-6 p-3 bg-yellow-50 border border-yellow-200 text-sm text-yellow-800 rounded">
          <strong>Debug /api/order/user response:</strong>
          <pre className="whitespace-pre-wrap max-h-48 overflow-auto">
            {JSON.stringify(lastResponse, null, 2)}
          </pre>
        </div>
      )} */}

      <div className="flex flex-col items-end w-max mb-8">
        <p className="text-2xl font-medium uppercase">my orders</p>
        <div className="w-20 h-0.5 bg-primary rounded-full"></div>
      </div>

      {(myOrders || []).map((order, index) => (
        <div
          key={index}
          className="border border-gray-300 rounded-lg mb-10 p-4 max-w-4xl"
        >
          {order?.deleted && (
            <div className="mb-3 p-3 bg-red-50 border border-red-200 text-red-700 rounded">
              <strong>Notice:</strong> This order was removed by the seller.
              {order.deletionReason && (
                <div className="mt-1">Reason: {order.deletionReason}</div>
              )}
              {order.deletedAt && (
                <div className="mt-1 text-sm text-gray-500">
                  Removed on: {new Date(order.deletedAt).toLocaleString()}
                </div>
              )}
            </div>
          )}

          <p className="flex justify-between md:items-center text-gray-400 md:font-medium max-md:flex-col">
            <span>OrderId: {order._id}</span>
            <span>Payment: {order.paymentType}</span>
            <span>
              Total Amount: {currency} {order.amount}
            </span>
          </p>

          {(order.items || []).map((item, i) => (
            <div
              key={i}
              className={`relative bg-white text-gray-500/70 ${
                order.items.length !== i + 1 && 'border-b'
              } border-gray-300 flex flex-col md:flex-row md:items-center justify-between p-4 py-5 md:gap-16 w-full`}
            >
              <div className="flex items-center mb-4 md:mb-0">
                <div className="bg-primary/10 p-4 rounded-lg">
                  <img
                    src={
                      item.product?.image
                        ? Array.isArray(item.product.image)
                          ? item.product.image[0]
                          : item.product.image
                        : item.productSnapshot?.image
                        ? Array.isArray(item.productSnapshot.image)
                          ? item.productSnapshot.image[0]
                          : item.productSnapshot.image
                        : ''
                    }
                    alt={item.product?.name || item.productSnapshot?.name || ''}
                    className="w-16 h-16"
                  />
                </div>

                <div className="ml-4">
                  <h2 className="text-xl font-medium text-gray-800">
                    {item.product?.name ||
                      item.productSnapshot?.name ||
                      'Product name not available'}
                  </h2>
                  <p>
                    Category:{' '}
                    {item.product?.category ||
                      item.productSnapshot?.category ||
                      'N/A'}
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-center md:ml-8 mb-4 md:mb-0">
                <p>Quantity: {item.quantity}</p>
                <p>Status: {order?.status}</p>
                <p>
                  Date:{' '}
                  {order?.createdAt
                    ? new Date(order.createdAt).toLocaleDateString()
                    : ''}
                </p>
              </div>

              <div>
                <p className="text-primary text-lg font-medium">
                  Amount: {currency}
                  {((item.product?.offerPrice ??
                    item.productSnapshot?.offerPrice) || 0) *
                    (item.quantity || 0)}
                </p>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

export default MyOrders;
