"""
Exploratory Data Analysis (EDA) & Statistical Visualization Script
Uses Pandas, NumPy, Matplotlib, and Seaborn to profile the financial
transaction dataset and export publication-quality EDA charts.
"""
import os
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns


def run_eda():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    csv_path = os.path.join(base_dir, "sample_transactions.csv")
    output_dir = os.path.join(base_dir, "eda_outputs")
    os.makedirs(output_dir, exist_ok=True)

    if not os.path.exists(csv_path):
        raise FileNotFoundError(f"Sample dataset not found at {csv_path}. Run backend/seed_data.py first.")

    df = pd.read_csv(csv_path)
    df["transaction_date"] = pd.to_datetime(df["transaction_date"], utc=True)
    df["hour"] = df["transaction_date"].dt.hour

    print("=== DATASET SUMMARY ===")
    print(f"Total Rows: {len(df)}")
    print(f"Columns: {list(df.columns)}")
    print("\nMissing Values per Column:")
    print(df.isna().sum())
    print("\nAmount Descriptive Statistics:")
    print(df["amount"].describe())

    # Set dark professional Matplotlib/Seaborn theme
    sns.set_theme(style="darkgrid")
    plt.rcParams.update({
        "figure.facecolor": "#0b1120",
        "axes.facecolor": "#111827",
        "axes.edgecolor": "#334155",
        "axes.labelcolor": "#e2e8f0",
        "text.color": "#f8fafc",
        "xtick.color": "#94a3b8",
        "ytick.color": "#94a3b8",
    })

    # 1. Amount Distribution (Log Scale)
    fig, ax = plt.subplots(figsize=(10, 5))
    sns.histplot(data=df, x="amount", hue="dataset_label", bins=40, kde=True, palette={0: "#06b6d4", 1: "#f43f5e"}, ax=ax)
    ax.set_title("Transaction Amount Distribution (Legitimate vs Flagged)", fontsize=13, fontweight="bold")
    ax.set_xlabel("Transaction Amount ($)")
    ax.set_ylabel("Count")
    plt.tight_layout()
    plt.savefig(os.path.join(output_dir, "amount_distribution.png"), dpi=150)
    plt.close()

    # 2. Transaction Type Breakdown
    fig, ax = plt.subplots(figsize=(10, 5))
    order = df["transaction_type"].value_counts().index
    sns.countplot(data=df, y="transaction_type", hue="dataset_label", order=order, palette={0: "#6366f1", 1: "#f43f5e"}, ax=ax)
    ax.set_title("Transactions by Type & Anomaly Label", fontsize=13, fontweight="bold")
    ax.set_xlabel("Transaction Count")
    ax.set_ylabel("Transaction Type")
    plt.tight_layout()
    plt.savefig(os.path.join(output_dir, "type_breakdown.png"), dpi=150)
    plt.close()

    # 3. Hourly Activity Heatmap / Distribution
    fig, ax = plt.subplots(figsize=(10, 4.5))
    hourly = df.groupby(["hour", "dataset_label"]).size().unstack(fill_value=0)
    hourly.plot(kind="bar", stacked=True, color=["#10b981", "#f59e0b"], ax=ax)
    ax.set_title("Hourly Transaction Volume (UTC)", fontsize=13, fontweight="bold")
    ax.set_xlabel("Hour of Day (0-23)")
    ax.set_ylabel("Transactions")
    ax.legend(["Normal", "Anomalous"])
    plt.tight_layout()
    plt.savefig(os.path.join(output_dir, "hourly_activity.png"), dpi=150)
    plt.close()

    print(f"\n[EDA] Charts saved to {output_dir}")


if __name__ == "__main__":
    run_eda()
