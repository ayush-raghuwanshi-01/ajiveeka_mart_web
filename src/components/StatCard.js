import { Card, Badge } from "react-bootstrap";

const StatCard = ({
  icon,
  iconBg,
  status,
  statusVariant,
  title,
  value,
  subtitle,
  trend,
  trendType, // "up" | "down"
}) => {
  return (
    <Card className="modern-stat-card">
      <div className="stat-top">
        <div className={`stat-icon ${iconBg}`}>
          {icon}
        </div>

        <Badge bg={statusVariant} className="stat-badge">
          {status}
        </Badge>
      </div>

      <div className="stat-body">
        <p className="stat-title">{title}</p>
        <h3 className="stat-value">{value}</h3>
        <p className="stat-subtitle">{subtitle}</p>
      </div>

      <div className={`stat-trend ${trendType}`}>
        {trendType === "up" ? "▲" : "▼"} {trend}
      </div>
    </Card>
  );
};

export default StatCard;
