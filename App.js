import React, { useEffect, useState, useCallback } from 'react';
import { StyleSheet, Text, View, TextInput, Button, FlatList, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import * as SQLite from 'expo-sqlite';

export default function App() {
  const [db, setDb] = useState(null);
  const [product, setProduct] = useState('');
  const [amount, setAmount] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const _db = await SQLite.openDatabaseAsync('shopping.db');
        await _db.execAsync(`
          CREATE TABLE IF NOT EXISTS items (
            id INTEGER PRIMARY KEY NOT NULL,
            product TEXT,
            amount TEXT
          );
        `);
        setDb(_db);
      } catch (e) {
        console.error('DB open/init error:', e);
        Alert.alert('Database error', 'Failed to open or initialize the database.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const refresh = useCallback(async () => {
    if (!db) return;
    const rows = await db.getAllAsync('SELECT * FROM items ORDER BY id DESC;');
    setItems(rows);
  }, [db]);

  useEffect(() => { if (db) refresh(); }, [db, refresh]);

  const addItem = async () => {
    if (!db) return;
    const p = product.trim(), a = amount.trim();
    if (!p || !a) { Alert.alert('Missing info', 'Please enter product and amount.'); return; }
    await db.runAsync('INSERT INTO items (product, amount) VALUES (?, ?);', [p, a]);
    setProduct(''); setAmount('');
    await refresh();
  };

  const deleteItem = async (id) => {
    if (!db) return;
    await db.runAsync('DELETE FROM items WHERE id = ?;', [id]);
    await refresh();
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center' }]}>
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 8 }}>Opening database…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      
      <TextInput style={styles.input} placeholder="Product" value={product} onChangeText={setProduct} />
      <TextInput style={styles.input} placeholder="Amount" value={amount} onChangeText={setAmount} />
      <View style={styles.buttons}>
        <Button title="Add" onPress={addItem} />
      </View>
      <Text style={styles.title}>Shopping List</Text>
      <FlatList
        style={styles.list}
        data={items}
        keyExtractor={(it) => it.id?.toString() ?? Math.random().toString(36)}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.rowText}>{item.product} — {item.amount}</Text>
            <View style={{width: 10}} />
            <TouchableOpacity onPress={() => deleteItem(item.id)}>
              <Text style={styles.link}>bought</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>No items yet.</Text>}
        contentContainerStyle={{ alignItems: 'center', paddingBottom: 24 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingTop: 50, alignItems: 'center', paddingHorizontal: 16 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 12 },
  input: { width: '90%', maxWidth: 520, height: 44, borderWidth: 1, borderColor: '#000', borderRadius: 8, paddingHorizontal: 12, marginBottom: 8 },
  buttons: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  list: { width: '100%', marginTop: 8 },
  row: { width: '92%', maxWidth: 560, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, backgroundColor: '#f7f7f7', marginVertical: 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowText: { fontSize: 16 },
  link: { color: '#0a84ff', fontWeight: '600' },
  empty: { color: '#777', marginTop: 16, textAlign: 'center' },
});