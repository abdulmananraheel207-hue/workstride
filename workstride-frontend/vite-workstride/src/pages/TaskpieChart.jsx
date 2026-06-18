import React from 'react';
import { Pie } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    ArcElement,
    Tooltip,
    Legend
} from 'chart.js';

// Register ChartJS components
ChartJS.register(ArcElement, Tooltip, Legend);

const TaskPieChart = ({ title, data }) => {
    // Default color palette
    const defaultColors = [
        'rgba(59, 130, 246, 0.8)',   // blue
        'rgba(16, 185, 129, 0.8)',   // green
        'rgba(245, 158, 11, 0.8)',   // yellow
        'rgba(239, 68, 68, 0.8)',    // red
        'rgba(139, 92, 246, 0.8)',   // purple
        'rgba(14, 165, 233, 0.8)',   // sky
        'rgba(20, 184, 166, 0.8)',   // teal
        'rgba(249, 115, 22, 0.8)',   // orange
        'rgba(156, 163, 175, 0.8)',  // gray
        'rgba(99, 102, 241, 0.8)',   // indigo
    ];

    // Status-specific colors
    const statusColors = {
        'pending': 'rgba(245, 158, 11, 0.8)',    // yellow
        'in-progress': 'rgba(59, 130, 246, 0.8)', // blue
        'completed': 'rgba(16, 185, 129, 0.8)',   // green
        'in progress': 'rgba(59, 130, 246, 0.8)', // blue (alternative spelling)
    };

    // Prepare chart data
    const prepareChartData = () => {
        if (!data || Object.keys(data).length === 0) {
            return {
                labels: ['No Data'],
                datasets: [{
                    data: [1],
                    backgroundColor: ['rgba(156, 163, 175, 0.8)'],
                    borderColor: ['rgba(156, 163, 175, 1)'],
                    borderWidth: 2,
                }]
            };
        }

        const labels = Object.keys(data);
        const values = Object.values(data);

        // Generate colors based on labels (use status colors if available, otherwise use default palette)
        const backgroundColors = labels.map((label, index) => {
            const lowerLabel = label.toLowerCase();
            return statusColors[lowerLabel] || defaultColors[index % defaultColors.length];
        });

        return {
            labels: labels.map(label => {
                // Format labels nicely
                if (label === 'in-progress') return 'In Progress';
                if (label === 'pending') return 'Pending';
                if (label === 'completed') return 'Completed';
                return label.charAt(0).toUpperCase() + label.slice(1);
            }),
            datasets: [{
                data: values,
                backgroundColor: backgroundColors,
                borderColor: backgroundColors.map(color => color.replace('0.8', '1')),
                borderWidth: 2,
                hoverOffset: 8,
            }]
        };
    };

    const chartData = prepareChartData();

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom',
                labels: {
                    padding: 15,
                    usePointStyle: true,
                    pointStyle: 'circle',
                    font: {
                        size: 12,
                        family: "'Inter', sans-serif"
                    },
                    color: '#374151'
                },
            },
            tooltip: {
                backgroundColor: 'rgba(255, 255, 255, 0.95)',
                titleColor: '#1F2937',
                bodyColor: '#374151',
                borderColor: '#E5E7EB',
                borderWidth: 1,
                padding: 12,
                cornerRadius: 8,
                callbacks: {
                    label: function (context) {
                        const label = context.label || '';
                        const value = context.parsed || 0;
                        const total = context.dataset.data.reduce((a, b) => a + b, 0);
                        const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                        return `${label}: ${value} (${percentage}%)`;
                    }
                }
            }
        },
        cutout: '0%', // Regular pie chart (not doughnut)
    };

    return (
        <div className="pie-chart-card">
            <div className="pie-chart-header">
                <h3 className="pie-chart-title">{title}</h3>
            </div>
            <div className="pie-chart-container">
                <Pie data={chartData} options={options} />
            </div>
            {Object.keys(data || {}).length === 0 && (
                <div className="pie-chart-empty">
                    <p>No data available</p>
                </div>
            )}
        </div>
    );
};

export default TaskPieChart;