import { LightningElement, wire, track } from 'lwc';
import saveBMIRecord from '@salesforce/apex/BMIController.saveBMIRecord';
import getBMIRecords from '@salesforce/apex/BMIController.getBMIRecords';
import deleteBMIRecord from '@salesforce/apex/BMIController.deleteBMIRecord';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex';

export default class BmiCalculator extends LightningElement {
  weight = '';
  height = '';
  bmi = null;

  @track records = [];
  @track error;
  wiredRecordsResult;

  columns = [
    { label: 'Created Date', fieldName: 'CreatedDate', type: 'date' },
    { label: 'Weight (kg)', fieldName: 'Weight__c', type: 'number' },
    { label: 'Height (cm)', fieldName: 'Height__c', type: 'number' },
    { label: 'BMI', fieldName: 'BMI__c', type: 'number' },
    {
      type: 'button',
      typeAttributes: {
        label: 'Delete',
        name: 'delete',
        title: 'Delete',
        variant: 'destructive',
        iconName: 'utility:delete'
      }
    }
  ];

  @wire(getBMIRecords)
  wiredRecords(result) {
    this.wiredRecordsResult = result;
    if (result.data) {
      this.records = result.data;
      this.error = undefined;
    } else if (result.error) {
      this.error = result.error;
      this.records = [];
    }
  }

  handleWeightChange(event) {
    this.weight = event.target.value;
    this.updateBmi();
  }

  handleHeightChange(event) {
    this.height = event.target.value;
    this.updateBmi();
  }

  updateBmi() {
    const w = parseFloat(this.weight);
    const h = parseFloat(this.height);
    if (!isFinite(w) || !isFinite(h) || h <= 0) {
      this.bmi = null;
      return;
    }
    const heightM = h / 100.0;
    const bmi = w / (heightM * heightM);
    this.bmi = bmi.toFixed(1);
  }

  get bmiCategory() {
    if (this.bmi === null) return '';
    const val = parseFloat(this.bmi);
    if (val < 18.5) return 'Underweight';
    if (val < 25) return 'Normal weight';
    if (val < 30) return 'Overweight';
    return 'Obese';
  }

  handleSave() {
    if (this.bmi === null) {
      this.showToast('Error', 'Please enter valid weight and height.', 'error');
      return;
    }

    saveBMIRecord({
      weight: parseFloat(this.weight),
      height: parseFloat(this.height),
      bmi: parseFloat(this.bmi)
    })
      .then(() => {
        this.showToast('Success', 'BMI Record saved!', 'success');
        return refreshApex(this.wiredRecordsResult);
      })
      .catch((error) => {
        this.showToast('Error', error.body.message, 'error');
      });
  }

  handleRowAction(event) {
    const actionName = event.detail.action.name;
    const row = event.detail.row;
    if (actionName === 'delete') {
      this.deleteRecord(row.Id);
    }
  }

  deleteRecord(recordId) {
    deleteBMIRecord({ recordId })
      .then(() => {
        this.showToast('Success', 'Record deleted.', 'success');
        return refreshApex(this.wiredRecordsResult);
      })
      .catch((error) => {
        this.showToast('Error', error.body.message, 'error');
      });
  }

  showToast(title, message, variant) {
    this.dispatchEvent(new ShowToastEvent({ title, message, variant }));
  }
}




