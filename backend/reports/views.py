
from rest_framework import generics
from accounts.permissions import IsSuperAdmin, IsHospitalAdmin
from .models import ReportLog
from .serializers import ReportLogSerializer
from rest_framework.views import APIView
from rest_framework.response import Response
from accounts.models import UserProfile
from hospitals.models import Hospital
from doctors.models import Doctor
from appointments.models import Appointment
from emergency.models import EmergencyCase
from django.db.models import Count, Sum
from django.db.models.functions import TruncMonth
from itertools import chain
from django.utils.dateparse import parse_date
from patients.models import Patient
from blood.models import (
    BloodRequest,
    BloodInventory,
    BloodDonor,
    Donation,
)

class ReportLogListCreateAPIView(generics.ListCreateAPIView):

    queryset = ReportLog.objects.all()
    serializer_class = ReportLogSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [(IsSuperAdmin | IsHospitalAdmin)()]

        return [IsSuperAdmin()]


class ReportLogDetailAPIView(generics.RetrieveUpdateDestroyAPIView):

    queryset = ReportLog.objects.all()
    serializer_class = ReportLogSerializer

    def get_permissions(self):
        if self.request.method in ['GET', 'HEAD', 'OPTIONS']:
            return [(IsSuperAdmin | IsHospitalAdmin)()]

        return [IsSuperAdmin()]


class SuperAdminDashboardAPIView(APIView):

    permission_classes = [IsSuperAdmin]

    def get(self, request):

        recent_hospitals = Hospital.objects.order_by(
            '-created_at'
        )[:5]

        hospital_data = []

        for hospital in recent_hospitals:
            hospital_data.append({
                'id': hospital.id,
                'name': hospital.name,
                'hospital_code': hospital.hospital_code,
                'city': hospital.city,
                'registration_date': hospital.created_at,
                'is_active': hospital.is_active,
            })

        # Hospital Registration Activity
        registration_activity = (
            Hospital.objects
            .annotate(month=TruncMonth('created_at'))
            .values('month')
            .annotate(total=Count('id'))
            .order_by('month')
        )

        registration_data = []

        for item in registration_activity:
            registration_data.append({
                'month': item['month'].strftime('%B %Y'),
                'total_hospitals': item['total'],
            })

        # Appointment Statistics
        appointment_statistics = {
            'pending': Appointment.objects.filter(
                status='PENDING'
            ).count(),

            'confirmed': Appointment.objects.filter(
                status='CONFIRMED'
            ).count(),

            'completed': Appointment.objects.filter(
                status='COMPLETED'
            ).count(),

            'cancelled': Appointment.objects.filter(
                status='CANCELLED'
            ).count(),
        }


        # Emergency Overview
        emergency_overview = {
            'critical': EmergencyCase.objects.filter(
                severity='CRITICAL'
            ).count(),

            'high': EmergencyCase.objects.filter(
                severity='HIGH'
            ).count(),

            'medium': EmergencyCase.objects.filter(
                severity='MEDIUM'
            ).count(),

            'low': EmergencyCase.objects.filter(
                severity='LOW'
            ).count(),

            'open_cases': EmergencyCase.objects.exclude(
                status='CLOSED'
            ).count(),
        }


        # Blood Request Overview
        blood_request_overview = {
            'total_requests': BloodRequest.objects.count(),

            'pending': BloodRequest.objects.filter(
                status='PENDING'
            ).count(),

            'approved': BloodRequest.objects.filter(
                status='APPROVED'
            ).count(),

            'fulfilled': BloodRequest.objects.filter(
                status='FULFILLED'
            ).count(),

            'cancelled': BloodRequest.objects.filter(
                status='CANCELLED'
            ).count(),
        }


        # Recent Platform Activities

        recent_hospital_activities = [
            {
                'type': 'Hospital Registration',
                'description': f'{hospital.name} registered on Lifora',
                'date': hospital.created_at,
            }
            for hospital in Hospital.objects.order_by('-created_at')[:5]
        ]

        recent_appointment_activities = [
            {
                'type': 'Appointment',
                'description': f'Appointment #{appointment.id} - {appointment.status}',
                'date': appointment.created_at,
            }
            for appointment in Appointment.objects.order_by('-created_at')[:5]
        ]

        recent_emergency_activities = [
            {
                'type': 'Emergency',
                'description': f'{case.case_type} emergency reported - {case.severity}',
                'date': case.reported_at,
            }
            for case in EmergencyCase.objects.order_by('-reported_at')[:5]
        ]

        recent_blood_activities = [
            {
                'type': 'Blood Request',
                'description': f'{blood_request.blood_group} - {blood_request.units_required} units requested',
                'date': blood_request.requested_at,
            }
            for blood_request in BloodRequest.objects.order_by('-requested_at')[:5]
        ]

        recent_activities = sorted(
            chain(
                recent_hospital_activities,
                recent_appointment_activities,
                recent_emergency_activities,
                recent_blood_activities,
            ),
            key=lambda activity: activity['date'],
            reverse=True
        )[:10]

        recent_activities_data = [
            {
                **activity,
                'date': activity['date'],
            }
            for activity in recent_activities
        ]



        dashboard_data = {
            'total_hospitals': Hospital.objects.count(),

            'active_hospitals': Hospital.objects.filter(
                is_active=True
            ).count(),

            'total_users': UserProfile.objects.exclude(
                role='SUPER_ADMIN'
            ).count(),

            'total_doctors': Doctor.objects.count(),

            'total_appointments': Appointment.objects.count(),

            'total_emergency_cases': EmergencyCase.objects.count(),

            'recent_hospitals': hospital_data,

            'hospital_registration_activity': registration_data,
            'appointment_statistics': appointment_statistics,
            'emergency_overview': emergency_overview,
            'blood_request_overview': blood_request_overview,
            'recent_activities': recent_activities_data,
        }

        return Response(dashboard_data)



class SystemReportsAPIView(APIView):

    permission_classes = [IsSuperAdmin]

    def get(self, request):

        # Read report filters
        hospital_id = request.query_params.get('hospital_id')
        city = request.query_params.get('city')
        state = request.query_params.get('state')
        start_date = request.query_params.get('start_date')
        end_date = request.query_params.get('end_date')

        start_date = parse_date(start_date) if start_date else None
        end_date = parse_date(end_date) if end_date else None

        if request.query_params.get('start_date') and not start_date:
            return Response(
                {'error': 'Invalid start_date. Use YYYY-MM-DD.'},
                status=400
            )

        if request.query_params.get('end_date') and not end_date:
            return Response(
                {'error': 'Invalid end_date. Use YYYY-MM-DD.'},
                status=400
            )

        if start_date and end_date and start_date > end_date:
            return Response(
                {'error': 'start_date cannot be after end_date.'},
                status=400
            )

        # Validate hospital filter
        if hospital_id:
            if not hospital_id.isdigit():
                return Response(
                    {'error': 'Invalid hospital_id.'},
                    status=400
                )

            if not Hospital.objects.filter(id=hospital_id).exists():
                return Response(
                    {'error': 'Hospital not found.'},
                    status=404
                )

        # Common date filter helper
        def apply_date_filter(queryset, field):
            if start_date:
                queryset = queryset.filter(
                    **{f'{field}__date__gte': start_date}
                )

            if end_date:
                queryset = queryset.filter(
                    **{f'{field}__date__lte': end_date}
                )

            return queryset
                # Hospital filters
        hospitals = Hospital.objects.all()

        if hospital_id:
            hospitals = hospitals.filter(id=hospital_id)

        if city:
            hospitals = hospitals.filter(city__icontains=city)

        if state:
            hospitals = hospitals.filter(state__icontains=state)

        # Separate hospital registration date filtering
        hospital_registrations = apply_date_filter(
            hospitals, 'created_at'
        )

        # Hospital IDs for other report calculations
        hospital_ids = list(
            hospitals.values_list('id', flat=True)
        )
        

        # Doctor reports
        doctors = Doctor.objects.all()

        if hospital_id or city or state:
            doctors = doctors.filter(hospital_id__in=hospital_ids)

        doctors = apply_date_filter(doctors, 'created_at')

               # Patient reports
        patients = Patient.objects.all()

        patients = apply_date_filter(
            patients, 'created_at'
        )

        # Hospital-associated patients through appointments
        if hospital_id or city or state:
            hospital_patients = patients.filter(
                appointments__hospital_id__in=hospital_ids
            ).distinct()
        else:
            hospital_patients = patients

        # Appointments
        appointments = Appointment.objects.all()

        if hospital_id or city or state:
            appointments = appointments.filter(
                hospital_id__in=hospital_ids
            )

        if start_date:
            appointments = appointments.filter(
                appointment_date__gte=start_date
            )

        if end_date:
            appointments = appointments.filter(
                appointment_date__lte=end_date
            )

        # Emergency cases
        emergencies = EmergencyCase.objects.all()

        if hospital_id or city or state:
            emergencies = emergencies.filter(
                hospital_id__in=hospital_ids
            )

        emergencies = apply_date_filter(
            emergencies, 'reported_at'
        )

        # Blood donations
        donations = Donation.objects.all()

        if hospital_id or city or state:
            donations = donations.filter(
                hospital_id__in=hospital_ids
            )

        if start_date:
            donations = donations.filter(
                donation_date__gte=start_date
            )

        if end_date:
            donations = donations.filter(
                donation_date__lte=end_date
            )
                # Hospital-associated blood donors
        blood_donors = BloodDonor.objects.all()

        blood_donors = apply_date_filter(
            blood_donors, 'created_at'
        )

        if hospital_id or city or state:
            blood_donors = blood_donors.filter(
                donations__hospital_id__in=hospital_ids
            ).distinct()

        # Blood inventory
        inventory = BloodInventory.objects.all()

        if hospital_id or city or state:
            inventory = inventory.filter(
                hospital_id__in=hospital_ids
            )

        inventory = apply_date_filter(
            inventory, 'updated_at'
        )

        # Blood requests
        blood_requests = BloodRequest.objects.all()

        if hospital_id or city or state:
            blood_requests = blood_requests.filter(
                hospital_id__in=hospital_ids
            )

        blood_requests = apply_date_filter(
            blood_requests, 'requested_at'
        )

        # Hospital-wise performance comparison
        hospital_comparison = []

        for hospital in hospitals:
            hospital_appointments = appointments.filter(
                hospital=hospital
            )

            hospital_emergencies = emergencies.filter(
                hospital=hospital
            )

            hospital_donations = donations.filter(
                hospital=hospital
            )

            hospital_comparison.append({
                'hospital_id': hospital.id,
                'hospital_name': hospital.name,
                'city': hospital.city,
                'state': hospital.state,
                'total_doctors': doctors.filter(
                    hospital=hospital
                ).count(),
                'total_appointments': hospital_appointments.count(),
                'completed_appointments': hospital_appointments.filter(
                    status='COMPLETED'
                ).count(),
                'emergency_cases': hospital_emergencies.count(),
                'blood_donations': hospital_donations.count(),
                'donated_units': hospital_donations.aggregate(
                    total=Sum('units_donated')
                )['total'] or 0,
            })

        # User role statistics
        user_profiles = UserProfile.objects.exclude(
            role='SUPER_ADMIN'
        )

        user_profiles = apply_date_filter(
            user_profiles, 'created_at'
        )

        if hospital_id or city or state:
            user_profiles = user_profiles.filter(
                hospital_id__in=hospital_ids
            )

        user_statistics = {
            'hospital_admins': user_profiles.filter(
                role='HOSPITAL_ADMIN'
            ).count(),
            'doctors': user_profiles.filter(
                role='DOCTOR'
            ).count(),
            'patients': hospital_patients.count(),
            'blood_donors': blood_donors.count(),
        }

        # Monthly appointment trend
        appointment_trend = (
            appointments
            .annotate(month=TruncMonth('appointment_date'))
            .values('month')
            .annotate(total=Count('id'))
            .order_by('month')
        )

        monthly_appointments = [
            {
                'month': item['month'].strftime('%b %Y'),
                'total': item['total'],
            }
            for item in appointment_trend
            if item['month']
        ]

        # Blood inventory summary
        inventory_summary = {
            'total_available_units': inventory.aggregate(
                total=Sum('units_available')
            )['total'] or 0,
            'total_reserved_units': inventory.aggregate(
                total=Sum('units_reserved')
            )['total'] or 0,
            'blood_groups': list(
                inventory.values('blood_group')
                .annotate(
                    available_units=Sum('units_available'),
                    reserved_units=Sum('units_reserved')
                )
                .order_by('blood_group')
            ),
        }

        # Final report response
        report_data = {
            'filters': {
                'hospital_id': hospital_id,
                'city': city,
                'state': state,
                'start_date': start_date,
                'end_date': end_date,
            },

            'summary': {
                'total_hospitals': hospital_registrations.count(),
                'total_doctors': doctors.count(),
                'total_patients': hospital_patients.count(),
                'total_appointments': appointments.count(),
                'total_emergency_cases': emergencies.count(),
                'total_blood_donations': donations.count(),
                'total_blood_requests': blood_requests.count(),
                'total_blood_donors': blood_donors.count(),
            },

            'user_statistics': user_statistics,

            'appointment_statistics': {
                'pending': appointments.filter(
                    status='PENDING'
                ).count(),
                'confirmed': appointments.filter(
                    status='CONFIRMED'
                ).count(),
                'completed': appointments.filter(
                    status='COMPLETED'
                ).count(),
                'cancelled': appointments.filter(
                    status='CANCELLED'
                ).count(),
            },

            'emergency_statistics': {
                'critical': emergencies.filter(
                    severity='CRITICAL'
                ).count(),
                'high': emergencies.filter(
                    severity='HIGH'
                ).count(),
                'medium': emergencies.filter(
                    severity='MEDIUM'
                ).count(),
                'low': emergencies.filter(
                    severity='LOW'
                ).count(),
                'closed': emergencies.filter(
                    status='CLOSED'
                ).count(),
            },

            'blood_statistics': {
                'donations': donations.count(),
                'donated_units': donations.aggregate(
                    total=Sum('units_donated')
                )['total'] or 0,
                'pending_requests': blood_requests.filter(
                    status='PENDING'
                ).count(),
                'fulfilled_requests': blood_requests.filter(
                    status='FULFILLED'
                ).count(),
                'inventory': inventory_summary,
            },

            'monthly_appointments': monthly_appointments,

            'hospital_comparison': hospital_comparison,
        }

        return Response(report_data)

