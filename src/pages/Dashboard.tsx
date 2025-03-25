import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { User, Settings, Bell, Calendar } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const dashboardItems = [
    {
      title: 'My Profile',
      description: 'View and edit your actor profile',
      icon: <User className="h-6 w-6" />,
      action: () => navigate('/profile'),
      buttonText: 'View Profile'
    },
    {
      title: 'Update Profile',
      description: 'Update your profile preferences',
      icon: <Settings className="h-6 w-6" />,
      action: () => navigate('/profile/edit'),
      buttonText: 'Edit Profile'
    },
    {
      title: 'Notifications',
      description: 'Check your casting notifications',
      icon: <Bell className="h-6 w-6" />,
      action: () => navigate('/notifications'),
      buttonText: 'View Notifications'
    },
    // {
    //   title: 'Upcoming Auditions',
    //   description: 'View your scheduled auditions',
    //   icon: <Calendar className="h-6 w-6" />,
    //   action: () => navigate('/auditions'),
    //   buttonText: 'View Schedule'
    // }
  ];

  return (
    <DashboardLayout title="Dashboard">
      <div className="space-y-6">
        {/* Welcome Section */}
        <Card>
          <CardHeader>
            <CardTitle>Welcome back, {user?.firstName || 'Actor'}!</CardTitle>
            <CardDescription>
              Manage your acting profile and check for new opportunities
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {dashboardItems.map((item, index) => (
            <Card key={index}>
              <CardHeader>
                <div className="flex items-center space-x-4">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    {item.icon}
                  </div>
                  <div>
                    <CardTitle className="text-xl">{item.title}</CardTitle>
                    <CardDescription>{item.description}</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Button 
                  onClick={item.action}
                  className="w-full"
                >
                  {item.buttonText}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
