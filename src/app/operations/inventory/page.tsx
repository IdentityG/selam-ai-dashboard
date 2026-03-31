'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function InventoryPage() {
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    fetchItems();

    const channel = supabase
      .channel('inventory-updates')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'inventory_items' },
        () => fetchItems(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function fetchItems() {
    const { data } = await supabase
      .from('inventory_items')
      .select('*')
      .order('status');
    setItems(data || []);
  }

  const statusStyle: Record<string, string> = {
    out_of_stock: 'bg-red-100 text-red-800 border border-red-300',
    critical: 'bg-orange-100 text-orange-800 border border-orange-300',
    low: 'bg-yellow-100 text-yellow-800 border border-yellow-300',
    adequate: 'bg-green-100 text-green-800 border border-green-300',
  };

  const stockPercentage = (item: any) =>
    Math.min(100, Math.round((item.current_stock / item.max_stock_level) * 100));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          📦 Smart Inventory
        </h1>
        <p className="text-gray-500 mt-1">
          AI-monitored inventory with demand-based forecasting
        </p>
      </div>

      {/* Import Risk Warning */}
      {items.filter((i) => i.is_imported && i.status !== 'adequate').length >
        0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <p className="text-sm text-red-800 font-semibold">
            🌍 Import Risk Alert
          </p>
          <p className="text-sm text-red-700 mt-1">
            {
              items.filter(
                (i) => i.is_imported && i.status !== 'adequate',
              ).length
            }{' '}
            imported items are running low. Given current forex constraints
            and logistics delays, consider local alternatives or emergency
            sourcing.
          </p>
        </div>
      )}

      {/* Inventory Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                Item
              </th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                Category
              </th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                Stock Level
              </th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                Status
              </th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                Days Left
              </th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                Lead Time
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.map((item) => {
              const daysLeft =
                item.daily_usage_avg > 0
                  ? Math.round(
                      item.current_stock / item.daily_usage_avg,
                    )
                  : 999;

              return (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <p className="font-medium text-gray-900">
                      {item.name}
                    </p>
                    {item.is_imported && (
                      <span className="text-xs text-blue-600">
                        🌍 Imported
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {item.category.replace('_', ' ')}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-24 bg-gray-200 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            stockPercentage(item) > 50
                              ? 'bg-green-500'
                              : stockPercentage(item) > 25
                                ? 'bg-yellow-500'
                                : 'bg-red-500'
                          }`}
                          style={{
                            width: `${stockPercentage(item)}%`,
                          }}
                        />
                      </div>
                      <span className="text-sm text-gray-700">
                        {item.current_stock} / {item.max_stock_level}{' '}
                        {item.unit}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${statusStyle[item.status]}`}
                    >
                      {item.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`text-sm font-medium ${
                        daysLeft <= item.lead_time_days
                          ? 'text-red-600'
                          : daysLeft <= item.lead_time_days * 2
                            ? 'text-yellow-600'
                            : 'text-gray-600'
                      }`}
                    >
                      {daysLeft === 999 ? '—' : `${daysLeft} days`}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {item.lead_time_days}d
                    {item.supplier_reliability === 'unreliable' && (
                      <span className="text-red-500 ml-1">⚠️</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}