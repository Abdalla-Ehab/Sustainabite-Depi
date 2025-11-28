import mongoose from "mongoose";

const connectDB = async()=>{
    try{
        mongoose.connection.on('connected', ()=> console.log("Database connected"));
        await mongoose.connect(`${process.env.MONGODB_URI}/greencart`)

        // Ensure proper unique index on `email` and remove any stray/incorrect index (eg. 'emain_1')
        try {
            const db = mongoose.connection.db;
            const indexes = await db.collection('users').indexes();

            // If there is an incorrectly named leftover index like 'emain_1', drop it
            const strayEmain = indexes.find((ix) => ix.name === 'emain_1' || (ix.key && ix.key.emain));
            if (strayEmain) {
                console.log('Dropping stray index "emain_1" on users collection');
                try { await db.collection('users').dropIndex('emain_1'); } catch (e) { /* ignore if already gone */ }
            }

            // Look for an existing email index
            const existingEmailIndex = indexes.find((ix) => ix.name === 'email_1' || (ix.key && ix.key.email === 1));

            const desiredPartial = { email: { $type: 'string' } };

            if (existingEmailIndex) {
                // If the existing index doesn't have the desired partialFilterExpression, replace it
                const existingPartial = existingEmailIndex.partialFilterExpression || null;
                const partialMatches = JSON.stringify(existingPartial) === JSON.stringify(desiredPartial);
                if (!partialMatches) {
                    console.log('Existing email index differs from desired one — dropping index', existingEmailIndex.name || 'email_1');
                    try { await db.collection('users').dropIndex(existingEmailIndex.name || 'email_1'); } catch (e) { console.warn('Failed to drop existing email index:', e.message); }
                    await db.collection('users').createIndex({ email: 1 }, { unique: true, partialFilterExpression: desiredPartial });
                    console.log('Recreated unique index on users.email with partialFilterExpression');
                } else {
                    console.log('Existing email index already matches desired configuration');
                }
            } else {
                // No existing email index — create the desired one
                await db.collection('users').createIndex({ email: 1 }, { unique: true, partialFilterExpression: desiredPartial });
                console.log('Created unique index on users.email');
            }
        } catch (err) {
            console.warn('Index check/create failed:', err.message);
        }
    }catch(error){
        console.error(error.message);
    }
}

export default connectDB;