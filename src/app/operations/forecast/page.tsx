'use client';

import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

export default function ForecastPage() {
  const [forecast, setForecast] = useState<any[]>([]);

  useEffect(() => {
    const apiUrl =
      process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    fetch(`${apiUrl}/api/operations/forecast`)
      .then((r) => r.json())
      .then(setForecast);
  }, []);

  const chartData = forecast.map((f) => ({
    date: new Date(f.forecast_date).toLocaleDateString('en', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }),
    Occupancy: Math.round((f.predicted_occupancy || 0) * 100),
    Restaurant: f.predicted_restaurant_covers || 0,
    Spa: f.predicted_spa_bookings || 0,
    Activities: f.predicted_activity_bookings || 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          📈 Demand Forecast
        </h1>
        <p className="text-gray-500 mt-1">
          AI-predicted demand for the next 7 days
        </p>
      </div>

      {/* Occupancy Chart */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Predicted Occupancy & Service Demand
        </h3>
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            <Bar dataKey="Occupancy" fill="#f59e0b" name="Occupancy %" />
            <Bar
              dataKey="Restaurant"
              fill="#10b981"
              name="Restaurant Covers"
            />
            <Bar dataKey="Spa" fill="#8b5cf6" name="Spa Bookings" />
            <Bar
              dataKey="Activities"
              fill="#3b82f6"
              name="Activity Bookings"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Daily Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {forecast.map((day) => {
          const occupancy = Math.round(
            (day.predicted_occupancy || 0) * 100,
          );
          const staffRec = day.staff_recommendation as Record<
            string,
            number
          >;
          const factors = day.factors as any;

          return (
            <div
              key={day.forecast_date}
              className={`bg-white rounded-xl border p-5 shadow-sm ${
                occupancy > 85
                  ? 'border-red-300'
                  : occupancy > 70
                    ? 'border-yellow-300'
                    : 'border-gray-200'
              }`}
            >
              <div className="flex justify-between items-center mb-3">
                <h4 className="font-semibold text-gray-900">
                  {new Date(day.forecast_date).toLocaleDateString(
                    'en',
                    { weekday: 'long', month: 'short', day: 'numeric' },
                  )}
                </h4>
                <span
                  className={`text-xl font-bold ${
                    occupancy > 85
                      ? 'text-red-600'
                      : occupancy > 70
                        ? 'text-yellow-600'
                        : 'text-green-600'
                  }`}
                >
                  {occupancy}%
                </span>
              </div>

              {factors && (
                <p className="text-xs text-gray-500 mb-3">
                  {factors.day_type} • {factors.season}
                  {factors.events !== 'none' && ` • ${factors.events}`}
                </p>
              )}

              <div className="space-y-1 text-sm">
                <p>🍽️ {day.predicted_restaurant_covers} covers</p>
                <p>💆 {day.predicted_spa_bookings} spa bookings</p>
                <p>🏔️ {day.predicted_activity_bookings} activities</p>
              </div>

              {staffRec && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <p className="text-xs font-semibold text-gray-600 mb-1">
                    👷 Recommended Staff:
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {Object.entries(staffRec).map(
                      ([dept, count]) => (
                        <span
                          key={dept}
                          className="px-2 py-0.5 bg-gray-100 rounded text-xs"
                        >
                          {dept.replace('_', ' ')}: {count as number}
                        </span>
                      ),
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}